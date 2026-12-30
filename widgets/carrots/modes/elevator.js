/*
 * Elevator.
 * We ride inside the car. Each tap goes up one floor: the giant number changes, the floors pass the door windows,
 * and it dings. Labeled floors are stops along the way. At the goal, the doors open on a party on the roof.
 */
Carrots.mode({
  key: 'elevator',
  again: 'elevator.ride',
  css: `
    /* ---- Elevator ---- */
    :root {
      --wall-1: #c9d0d7; --wall-2: #eef1f4; --brush: rgba(255, 255, 255, .22); --brush-2: rgba(0, 0, 0, .035);
      --frame: #8b949d; --frame-hi: #b9c1c9; --door-1: #aeb7c0; --door-2: #e6eaee; --door-3: #c2cad1; --seam: #5d666f;
      --floor-1: #8e969e; --floor-2: #6f7881; --sill: #c7ccd1; --bezel: #2b3036; --screen: #090a0b;
      --seg-on: #ffb21f; --seg-off: rgba(255, 178, 31, .1); --plate-bg: #f6f3ea; --plate-fg: #3a3a3a; --plate-lit: #fff3c4; --plate-lit-fg: #5a3b00;
      --panel: #d9dee3; --panel-edge: #a3acb5; --btn-off: #4a5058; --btn-ring: #e9edf0; --label: #2f3439; --label-dim: #6b737b;
      --vision: #1c2228; --slab: #59636d;
    }
    :root[data-dark="1"] {
      --wall-1: #23272c; --wall-2: #3a4047; --brush: rgba(255, 255, 255, .05); --brush-2: rgba(0, 0, 0, .12);
      --frame: #15181b; --frame-hi: #2d3237; --door-1: #4b535c; --door-2: #79838d; --door-3: #5a636c; --seam: #0d0f11;
      --floor-1: #1b1e21; --floor-2: #121416; --sill: #50575e; --bezel: #111315; --screen: #050506;
      --plate-bg: #2a2d31; --plate-fg: #d7dbe0; --plate-lit: #5a4310; --plate-lit-fg: #ffe7a3;
      --panel: #34393f; --panel-edge: #1a1d20; --btn-off: #1e2125; --btn-ring: #6b747d; --label: #e5e8eb; --label-dim: #9aa3ab;
      --vision: #07090b; --slab: #39414a;
    }
    #win { background:
        repeating-linear-gradient(90deg, var(--brush) 0 1px, transparent 1px 3px, var(--brush-2) 3px 4px, transparent 4px 7px),
        linear-gradient(90deg, var(--wall-1), var(--wall-2) 50%, var(--wall-1)); }
    #win > div, #win > svg { position: absolute; }
    #floor { left: 0; right: 0; bottom: 0; background: linear-gradient(var(--floor-1), var(--floor-2)); }
    #floor::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: rgba(0, 0, 0, .25); }
  
    #disp { border-radius: 14px; background: var(--bezel); box-shadow: inset 0 2px 0 rgba(255, 255, 255, .14), 0 6px 18px rgba(0, 0, 0, .25); box-sizing: border-box; }
    #disp svg { position: absolute; inset: 7%; width: 86%; height: 86%; overflow: visible; }
    #dispIn { position: absolute; inset: 5%; border-radius: 9px; background: radial-gradient(120% 120% at 50% 0%, #17130b, var(--screen)); box-shadow: inset 0 0 18px rgba(0, 0, 0, .9); }
    .seg { transition: fill .12s; }
    .seg.on { fill: var(--seg-on); }
    .seg.off { fill: var(--seg-off); }
    .arw { fill: var(--seg-off); transition: fill .15s; }
    .arw.on { fill: var(--seg-on); }
    .arw.dim { fill: rgba(255, 178, 31, .35); }
    #disp.flick .seg.on { animation: flick .22s steps(2) 1; }
    @keyframes flick { 50% { fill: var(--seg-off); } }
    body.rm #disp.flick .seg.on { animation: none; }
    body.rm .seg, body.rm .arw, body.rm #plate, body.rm #panel .pb { transition: none; }
  
    #plate {
      box-sizing: border-box; border-radius: 10px; background: var(--plate-bg); color: var(--plate-fg);
      box-shadow: inset 0 0 0 2px rgba(0, 0, 0, .08), 0 2px 6px rgba(0, 0, 0, .12);
      display: flex; align-items: center; justify-content: center; gap: .35em; white-space: nowrap; overflow: hidden; font-weight: 750;
      transition: background .3s, color .3s, box-shadow .3s;
    }
    #plate.lit { background: var(--plate-lit); color: var(--plate-lit-fg); box-shadow: inset 0 0 0 2px rgba(255, 178, 31, .6), 0 0 22px rgba(255, 190, 60, .55); }
    #plate.pop { animation: platePop .5s cubic-bezier(.2, .9, .3, 1.3); }
    @keyframes platePop { 0% { transform: scale(.88); } 60% { transform: scale(1.06); } 100% { transform: none; } }
    body.rm #plate.pop { animation: none; }
    #plate svg { height: .8em; width: .8em; flex: none; fill: currentColor; opacity: .7; }
    #plate .pn { font-variant-numeric: tabular-nums; opacity: .75; }
    #plate .tx { overflow: hidden; text-overflow: ellipsis; }
  
    #frame { box-sizing: border-box; border-radius: 6px 6px 0 0; background: var(--frame); box-shadow: inset 0 0 0 2px var(--frame-hi), 0 4px 14px rgba(0, 0, 0, .25); }
    #doors { overflow: hidden; z-index: 3; }
    .door {
      position: absolute; top: 0; bottom: 0; width: 50%; box-sizing: border-box;
      background: repeating-linear-gradient(90deg, var(--brush) 0 1px, transparent 1px 3px, var(--brush-2) 3px 4px, transparent 4px 6px),
        linear-gradient(90deg, var(--door-1), var(--door-2) 38%, var(--door-3) 72%, var(--door-1));
      transition: transform 1.1s cubic-bezier(.55, .05, .3, 1);
    }
    .door.L { left: 0; border-right: 1.5px solid var(--seam); }
    .door.R { right: 0; border-left: 1.5px solid var(--seam); }
    #doors.open .door.L { transform: translateX(-101%); }
    #doors.open .door.R { transform: translateX(101%); }
    body.rm .door { transition: none; }
    .vision { position: absolute; top: 12%; height: 40%; width: 36%; border-radius: 6px; overflow: hidden;
      background: repeating-linear-gradient(0deg, transparent 0 18px, rgba(255, 255, 255, .05) 18px 20px), linear-gradient(180deg, #2c3a46, var(--vision));
      box-shadow: inset 0 0 0 3px rgba(0, 0, 0, .3), 0 0 0 3px var(--frame-hi); }
    .door.L .vision { right: 14%; }
    .door.R .vision { left: 14%; }
    .slab { position: absolute; left: 0; right: 0; height: 18%; top: 120%; background: linear-gradient(#b7c1ca, #6d7883 40%, #3a434c);
      box-shadow: 0 -3px 0 #f2c94c inset; }
    .vision::after { content: ""; position: absolute; inset: 0; background: linear-gradient(120deg, rgba(255, 255, 255, .28), rgba(255, 255, 255, .06) 35%, transparent 36%, transparent 62%, rgba(255, 255, 255, .08) 63%, transparent 75%); }
    .rail { position: absolute; border-radius: 999px; background: linear-gradient(180deg, #ffffff, #b9c1c9 45%, #7f8892); box-shadow: 0 3px 6px rgba(0, 0, 0, .2); }
    [data-dark="1"] .rail { background: linear-gradient(180deg, #9aa3ad, #5a636c 45%, #2b3036); }
    .rail::before, .rail::after { content: ""; position: absolute; top: 100%; width: 22%; max-width: 14px; height: 120%; background: inherit; border-radius: 3px; }
    .rail::before { left: 8%; } .rail::after { right: 8%; }
    #win::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 9%; pointer-events: none; z-index: 1;
      background: linear-gradient(rgba(255, 255, 255, .55), transparent); }
    [data-dark="1"] #win::before { background: linear-gradient(rgba(255, 220, 160, .1), transparent); }
    #sill { border-radius: 2px; background: repeating-linear-gradient(90deg, var(--sill) 0 6px, rgba(0, 0, 0, .25) 6px 8px); z-index: 2; }
  
    #panel { box-sizing: border-box; border-radius: 12px; background: linear-gradient(160deg, var(--panel), color-mix(in srgb, var(--panel) 80%, #000)); box-shadow: inset 0 0 0 2px var(--panel-edge), 0 4px 12px rgba(0, 0, 0, .18); overflow: hidden; }
    #panel .prow { position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: .45em; white-space: nowrap; }
    #panel .pb { flex: none; border-radius: 50%; display: grid; place-items: center; font-weight: 800; box-sizing: border-box; background: var(--btn-off); color: #c9ced3; border: 3px solid var(--btn-ring); font-variant-numeric: tabular-nums; transition: background .3s, box-shadow .3s, color .3s; }
    #panel .pb.lit { background: #ffcf57; color: #4a2e00; box-shadow: 0 0 14px rgba(255, 190, 60, .85); }
    #panel .pb.here { background: #6ee7a0; color: #053b1c; box-shadow: 0 0 14px rgba(110, 231, 160, .8); }
    #panel .pl { overflow: hidden; white-space: normal; line-height: 1.08; color: var(--label); font-weight: 700; min-width: 0; }
    #panel .pl.done { color: var(--label-dim); text-decoration: line-through; text-decoration-thickness: 2px; }
  
    #speaker { position: absolute; padding: 0; border: 0; border-radius: 50%; background: radial-gradient(circle, rgba(0, 0, 0, .35) 1.4px, transparent 1.8px) 0 0 / 9px 9px, radial-gradient(circle at 40% 35%, var(--wall-2), var(--wall-1)); box-shadow: inset 0 0 0 3px var(--frame-hi), 0 2px 6px rgba(0, 0, 0, .2); cursor: pointer; }
    #speaker .note { position: absolute; left: 50%; top: 10%; font-size: 1.1em; color: var(--accent); opacity: 0; pointer-events: none; }
    #speaker .glyph { position: absolute; inset: 0; display: grid; place-items: center; font-size: 1.3em; color: var(--label-dim); opacity: .55; pointer-events: none; }
    #speaker.on .glyph { color: var(--accent); opacity: 1; }
    #speaker.on .note { animation: note 2.4s ease-out infinite; }
    #speaker.on .note.n2 { animation-delay: 1.2s; }
    body.rm #speaker.on .note { animation: none; opacity: .9; }
    body.rm #speaker.on .note.n2 { display: none; }
    @keyframes note { 0% { opacity: 0; transform: translate(0, 0) rotate(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(26px, -46px) rotate(18deg); } }
  
    /* The roof */
    #roof { left: 0; top: 0; right: 0; bottom: 0; z-index: 2; pointer-events: none; visibility: hidden; transition: clip-path .85s cubic-bezier(.6, 0, .25, 1); }
    #roof.shown { visibility: visible; }
    #roof.full { z-index: 25; pointer-events: auto; }
    body.rm #roof { transition: none; }
    #roofSvg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #reward { position: absolute; left: 6%; right: 6%; display: flex; align-items: center; justify-content: center; text-align: center; color: #fff; font-weight: 850; line-height: 1.05; overflow: hidden;
      text-shadow: 0 0 .12em rgba(255, 210, 120, .95), 0 0 .45em rgba(255, 120, 200, .55), 0 .06em 0 rgba(0, 0, 0, .25); }
    #reward.pop { animation: rewardIn .7s cubic-bezier(.2, .9, .3, 1.25) both; }
    #roof:not(.full) #reward, #roof:not(.full) #roofTag { opacity: 0; }
    @keyframes rewardIn { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    #roofTag { position: absolute; left: 0; right: 0; display: flex; justify-content: center; }
    #roofTag span { display: inline-flex; align-items: center; gap: .4em; padding: .18em .7em; border-radius: 999px; background: rgba(0, 0, 0, .35); color: #ffd36b; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .bulb { animation: bulb 2.2s ease-in-out infinite; }
    @keyframes bulb { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
    .confetti { animation: fall linear infinite; }
    @keyframes fall { from { transform: translateY(-40px) rotate(0); } to { transform: translateY(var(--fall, 600px)) rotate(var(--spin, 540deg)); } }
    .balloon { animation: rise 9s linear infinite; }
    @keyframes rise { from { transform: translateY(0); } to { transform: translateY(var(--rise, -900px)); } }
    body.rm .bulb, body.rm .confetti, body.rm .balloon, body.rm #reward.pop { animation: none; }
  `,
  html: `
    <div id="floor"></div>
    <button id="speaker" class="nostep" type="button"><span class="glyph">♪</span><span class="note">♪</span><span class="note n2">♫</span></button>
    <div class="rail" id="railL"></div><div class="rail" id="railR"></div>
    <div id="disp"><div id="dispIn"></div><svg id="dispSvg" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg></div>
    <div id="plate"></div>
    <div id="frame"></div>
    <div id="sill"></div>
    <div id="panel" aria-hidden="true"></div>
    <div id="roof"><svg id="roofSvg" preserveAspectRatio="none" aria-hidden="true"></svg><div id="roofTag"></div><div id="reward"></div></div>
    <div id="doors"><div class="door L"><div class="vision"><div class="slab"></div></div></div><div class="door R"><div class="vision"><div class="slab"></div></div></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), disp = $('disp'), dispSvg = $('dispSvg'), plate = $('plate'), doors = $('doors'), frame = $('frame'), sill = $('sill'), floorEl = $('floor');
    const panel = $('panel'), speaker = $('speaker'), roof = $('roof'), roofSvg = $('roofSvg'), reward = $('reward'), roofTag = $('roofTag'), railL = $('railL'), railR = $('railR');
    // Stops along the way: each is typed as its floor and its words, as in "5 Snack". The teacher's own, or else the usual three.
    const readStop = (x, i) => { const m = /^\s*(\d{1,3})[\s:.,)–-]*(\S.*)$/.exec(x); return m ? { floor: +m[1], text: m[2].trim() } : { floor: (i + 1) * 5, text: x }; };
    const own = ['stop1', 'stop2', 'stop3'].map((k, i) => C.word(k) && readStop(C.word(k), i)).filter(Boolean);
    const stops = (!C.opt('stops') ? [] : own.length ? own : [t('elevator.stop1'), t('elevator.stop2'), t('elevator.stop3')].map(readStop))
      .filter(l => l.floor > 0 && l.floor < S.goal).sort((a, b) => a.floor - b.floor);
    let music = C.opt('music'), G = {}, cells = Math.max(2, String(S.goal).length), roofOpen = false;

    // ---- The floor display: amber seven-segment digits ----
    const SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', L: 'fed', P: 'abefg', b: 'cdefg', ' ': '' };
    function segPoly(k, ox) {
      const L = 9, R = 53, T = 7, M = 50, B = 93, w = 11, g = 2.2, hw = w / 2;
      const hz = (y, x1, x2) => [[x1 + g, y], [x1 + g + hw, y - hw], [x2 - g - hw, y - hw], [x2 - g, y], [x2 - g - hw, y + hw], [x1 + g + hw, y + hw]];
      const vt = (x, y1, y2) => [[x, y1 + g], [x + hw, y1 + g + hw], [x + hw, y2 - g - hw], [x, y2 - g], [x - hw, y2 - g - hw], [x - hw, y1 + g + hw]];
      const p = { a: hz(T, L, R), g: hz(M, L, R), d: hz(B, L, R), f: vt(L, T, M), b: vt(R, T, M), e: vt(L, M, B), c: vt(R, M, B) }[k];
      return p.map(([x, y]) => (x + ox).toFixed(1) + ',' + y.toFixed(1)).join(' ');
    }
    function buildDisplay() {
      const W = 46 + cells * 66;
      dispSvg.setAttribute('viewBox', `0 0 ${W} 100`);
      let out = '<defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
      out += '<path class="arw" id="aUp" d="M20,14 L36,38 L4,38 Z"/><path class="arw" id="aDn" d="M20,86 L36,62 L4,62 Z"/>';
      out += '<g filter="url(#glow)" transform="skewX(-6) translate(6 0)">';
      for (let i = 0; i < cells; i++) for (const k of 'abcdefg') out += `<polygon class="seg off" data-c="${i}" data-k="${k}" points="${segPoly(k, 46 + i * 66)}"/>`;
      out += '</g>';
      dispSvg.innerHTML = out;
    }
    function showNumber(n) {
      let str = n === 0 ? t('elevator.lobby') : String(n);
      str = str.padStart(cells, ' ').slice(-cells);
      dispSvg.querySelectorAll('.seg').forEach(el => {
        const ch = str[+el.dataset.c], on = (SEGS[ch] || '').includes(el.dataset.k);
        el.setAttribute('class', 'seg ' + (on ? 'on' : 'off'));
      });
    }
    function arrows(dir) {
      const up = $('aUp'), dn = $('aDn');
      if (!up) return;
      up.setAttribute('class', 'arw' + (dir > 0 ? ' on' : S.count < S.goal ? ' dim' : ''));
      dn.setAttribute('class', 'arw' + (dir < 0 ? ' on' : ''));
    }

    // ---- The plate under the number: the stop we're at, or the next one ----
    const UP = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1 9.5 8.5H.5Z"/></svg>';
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function drawPlate(pop) {
      const here = stops.find(l => l.floor === S.count);
      plate.classList.toggle('lit', !!here || S.count === S.goal);
      if (S.count === S.goal) plate.innerHTML = `<span class="tx">${esc(t('elevator.roof'))}</span>`;
      else if (here) plate.innerHTML = `<span class="tx">${esc(here.text)}</span>`;
      else {
        const nx = stops.find(l => l.floor > S.count);
        plate.innerHTML = nx ? `${UP}<span class="pn">${nx.floor}</span><span class="tx">${esc(nx.text)}</span>` : `${UP}<span class="pn">${S.goal}</span><span class="tx">${esc(t('elevator.roof'))}</span>`;
      }
      plate.setAttribute('aria-label', plate.textContent);
      C.fit(plate, G.plateFs, 9);
      if (pop && !S.rm) { plate.classList.remove('pop'); void plate.offsetWidth; plate.classList.add('pop'); }
    }

    // ---- The button panel: stops still to come are lit ----
    function drawPanel() {
      if (!G.wide) { panel.style.display = 'none'; return; }
      panel.style.display = '';
      const list = [{ floor: S.goal, roof: true }].concat(stops.slice().reverse()).concat([{ floor: 0, lobby: true }]);
      const pad = G.panelW * .1, rh = Math.min((G.panelH - pad * 2) / list.length, G.panelW * .3, 90), bs = rh * .74;
      panel.innerHTML = '';
      const y0 = (G.panelH - rh * list.length) / 2;
      list.forEach((it, i) => {
        const lit = !it.lobby && it.floor > S.count, here = it.floor === S.count;
        const label = it.roof ? C.prize() || t('elevator.roof') : it.lobby ? '' : it.text;
        const done = !it.roof && !it.lobby && it.floor < S.count;
        const r = h('div', { class: 'prow', style: `top:${(y0 + i * rh).toFixed(1)}px;height:${rh.toFixed(1)}px;padding:0 ${pad.toFixed(1)}px;font-size:${(rh * .3).toFixed(1)}px` },
          h('div', { class: 'pb' + (here ? ' here' : lit ? ' lit' : ''), style: `width:${bs.toFixed(1)}px;height:${bs.toFixed(1)}px;font-size:${(bs * (String(it.floor).length > 2 ? .34 : .42)).toFixed(1)}px`, text: it.lobby ? t('elevator.lobby') : it.roof ? 'R' : String(it.floor) }),
          h('div', { class: 'pl' + (done ? ' done' : ''), text: label }));
        panel.appendChild(r);
        const pl = r.querySelector('.pl');
        pl.style.maxHeight = rh * .94 + 'px';
        if (pl.textContent) C.fit(pl, rh * .3, 9);
      });
    }

    // ---- The roof party, drawn for this window's size ----
    function drawRoof() {
      const W = G.w, H = G.h, dark = C.dark(), r = C.rng(42);
      roofSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const sky = dark ? ['#0b1030', '#1d2560', '#3b2f73'] : ['#3d3488', '#b5559c', '#ff9b6a'];
      let o = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
        ${['#ff5d73', '#ffd23f', '#4ade80', '#60a5fa', '#f472b6', '#a78bfa'].map((c, i) => `<radialGradient id="bg${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".45" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
        <mask id="moonM"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/><circle cx="${W * .82 + Math.min(W, H) * .03}" cy="${H * .2 - Math.min(W, H) * .014}" r="${Math.min(W, H) * .055}" fill="#000"/></mask></defs>`;
      o += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
      for (let i = 0; i < 40; i++) o += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H * .5).toFixed(1)}" r="${(.6 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(dark ? .5 + r() * .5 : .2 + r() * .3).toFixed(2)}"/>`;
      const hz = H * .78;
      o += dark ? `<circle cx="${W * .82}" cy="${H * .2}" r="${Math.min(W, H) * .06}" fill="#fff6d8" mask="url(#moonM)"/>`
        : `<circle cx="${W * .22}" cy="${hz - H * .02}" r="${Math.min(W, H) * .11}" fill="#ffd27a" opacity=".9"/>`;
      // The city, two rows deep, with lit windows.
      [[.62, dark ? '#141a3a' : '#5b3f7f', .55], [.72, dark ? '#0b0f24' : '#3b2a5c', 1]].forEach(([top, col, lit]) => {
        let x = -10;
        while (x < W + 10) {
          const bw = W * (.04 + r() * .07), bh = H * (1 - top) * (.35 + r() * .65), by = hz - bh + H * .06;
          o += `<rect x="${x.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - by).toFixed(1)}" fill="${col}"/>`;
          const ws = Math.max(3, bw / 7);
          for (let wy = by + ws; wy < hz; wy += ws * 2.2) for (let wx = x + ws; wx < x + bw - ws; wx += ws * 2) if (r() < .35 * lit) o += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${(ws * .9).toFixed(1)}" height="${(ws * 1.1).toFixed(1)}" fill="#ffd98a" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
          x += bw + W * .006;
        }
      });
      // The roof deck and its railing.
      o += `<rect x="0" y="${hz.toFixed(1)}" width="${W}" height="${(H - hz).toFixed(1)}" fill="${dark ? '#2a2733' : '#6b5a6e'}"/>`;
      o += `<rect x="0" y="${hz.toFixed(1)}" width="${W}" height="${Math.max(3, H * .008).toFixed(1)}" fill="${dark ? '#4a4558' : '#8c7a8f'}"/>`;
      for (let k = 1; k < 6; k++) { const yy = hz + (H - hz) * Math.pow(k / 6, 1.6); o += `<line x1="0" y1="${yy.toFixed(1)}" x2="${W}" y2="${yy.toFixed(1)}" stroke="#000" stroke-opacity=".12" stroke-width="1.5"/>`; }
      for (let k = -8; k <= 8; k++) o += `<line x1="${(W / 2 + k * W * .06).toFixed(1)}" y1="${hz.toFixed(1)}" x2="${(W / 2 + k * W * .2).toFixed(1)}" y2="${H}" stroke="#000" stroke-opacity=".08" stroke-width="1.5"/>`;
      const railY = hz - H * .07;
      o += `<line x1="0" y1="${railY.toFixed(1)}" x2="${W}" y2="${railY.toFixed(1)}" stroke="${dark ? '#55506a' : '#e9dcef'}" stroke-width="${Math.max(2, H * .006).toFixed(1)}"/>`;
      for (let x = 0; x < W; x += Math.max(18, W * .03)) o += `<line x1="${x.toFixed(1)}" y1="${railY.toFixed(1)}" x2="${x.toFixed(1)}" y2="${hz.toFixed(1)}" stroke="${dark ? '#55506a' : '#e9dcef'}" stroke-width="${Math.max(1.5, H * .004).toFixed(1)}"/>`;
      // Balloons.
      const BC = ['#ff5d73', '#ffd23f', '#4ade80', '#60a5fa', '#f472b6', '#a78bfa'];
      for (let i = 0; i < 5; i++) {
        const bx = W * (.08 + i * .21 + r() * .05), br = Math.min(W, H) * (.035 + r() * .015), by = H * (.42 + r() * .25);
        o += `<g class="balloon" style="--rise:${(-H * 1.3).toFixed(0)}px;animation-delay:${(-r() * 9).toFixed(2)}s"><path d="M${bx},${by + br * 1.15} q${br * .3},${br * 1.4} ${-br * .1},${br * 2.6}" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="1.2"/>
          <ellipse cx="${bx}" cy="${by}" rx="${br * .86}" ry="${br}" fill="${BC[i % 6]}"/><ellipse cx="${bx - br * .3}" cy="${by - br * .35}" rx="${br * .18}" ry="${br * .3}" fill="#fff" opacity=".45"/></g>`;
      }
      // String lights: two strands that sag across the top.
      const bulbR = Math.max(4, Math.min(W, H) * .016);
      [[H * .05, H * .2], [H * .11, H * .3]].forEach(([y0, sag], si) => {
        const pt = k => [k * W, y0 + sag * 4 * k * (1 - k)];
        let d = 'M' + pt(0).join(',');
        for (let k = .02; k <= 1.001; k += .02) d += ' L' + pt(k).map(v => v.toFixed(1)).join(',');
        o += `<path d="${d}" stroke="${dark ? '#59607a' : '#2b2140'}" stroke-width="1.6" fill="none"/>`;
        const n = Math.max(6, Math.round(W / (bulbR * 9)));
        for (let i = 0; i <= n; i++) {
          const [x, y] = pt((i + (si ? .5 : 0)) / (n + .5)), c = BC[(i + si * 2) % 6];
          const by = y + bulbR * 1.6;
          o += `<rect x="${(x - bulbR * .35).toFixed(1)}" y="${(y - 1).toFixed(1)}" width="${(bulbR * .7).toFixed(1)}" height="${(bulbR * .9).toFixed(1)}" rx="1" fill="${dark ? '#59607a' : '#2b2140'}"/>
            <g class="bulb" style="animation-delay:${(-(i * .37 + si * .2) % 2.2).toFixed(2)}s"><circle cx="${x.toFixed(1)}" cy="${by.toFixed(1)}" r="${(bulbR * 3).toFixed(1)}" fill="url(#bg${(i + si * 2) % 6})"/>
            <path d="M${(x - bulbR * .8).toFixed(1)},${(by - bulbR * .5).toFixed(1)} a${(bulbR * .8).toFixed(1)},${(bulbR * 1.1).toFixed(1)} 0 1 0 ${(bulbR * 1.6).toFixed(1)},0 L${(x + bulbR * .35).toFixed(1)},${(y + bulbR * .2).toFixed(1)} L${(x - bulbR * .35).toFixed(1)},${(y + bulbR * .2).toFixed(1)}Z" fill="${c}"/>
            <ellipse cx="${(x - bulbR * .3).toFixed(1)}" cy="${(by - bulbR * .1).toFixed(1)}" rx="${(bulbR * .2).toFixed(1)}" ry="${(bulbR * .4).toFixed(1)}" fill="#fff" opacity=".7"/></g>`;
        }
      });
      // Confetti.
      for (let i = 0; i < 46; i++) {
        const x = r() * W, y = r() * H * .9, s = Math.max(4, Math.min(W, H) * .012);
        o += `<rect class="confetti" x="${x.toFixed(1)}" y="${(S.rm ? y : -20).toFixed(1)}" width="${(s * .6).toFixed(1)}" height="${s.toFixed(1)}" fill="${BC[i % 6]}" style="--fall:${(H + 60).toFixed(0)}px;--spin:${((r() - .5) * 1080).toFixed(0)}deg;animation-duration:${(3 + r() * 3).toFixed(2)}s;animation-delay:${(-r() * 6).toFixed(2)}s" transform="rotate(${(r() * 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
      roofSvg.innerHTML = o;
      const tagFs = clamp(H * .045, 11, 30), tagTop = H * .17, rTop = tagTop + tagFs * 1.6 + H * .025;
      roofTag.style.top = tagTop + 'px';
      roofTag.innerHTML = `<span style="font-size:${tagFs.toFixed(1)}px">${UP}${S.goal} · ${esc(t('elevator.roof'))}</span>`;
      roofTag.querySelector('svg').setAttribute('style', 'width:.8em;height:.8em;fill:currentColor');
      reward.style.top = rTop + 'px'; reward.style.height = Math.max(20, H * .66 - rTop) + 'px';
      reward.textContent = C.reward();
      const small = C.fit(reward, Math.min(H * .2, 150), 10) < 11;
      C.banner(small);
      if (small) reward.textContent = '';
    }
    const doorRect = () => `inset(${G.doorY}px ${G.w - G.doorX - G.doorW}px ${G.h - G.doorY - G.doorH}px ${G.doorX}px)`;
    function setRoof(state) { // 'closed' | 'peek' (doors open) | 'full'
      roofOpen = state !== 'closed';
      roof.classList.toggle('shown', state !== 'closed');
      roof.classList.toggle('full', state === 'full');
      roof.style.clipPath = state === 'full' ? 'inset(0px 0px 0px 0px)' : doorRect();
      doors.classList.toggle('open', state !== 'closed');
    }

    // ---- Layout ----
    function layout(w, hh) {
      const g = G = { w, h: hh };
      const m = Math.min(w, hh), btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      g.pad = Math.round(clamp(m * .04, 6, 30));
      g.tiny = hh < 240 || w < 280;
      g.wide = !g.tiny && w / hh > 1.25 && w >= 560;
      const floorH = btn + gap * 2;
      floorEl.style.height = floorH + 'px';
      if (g.tiny) {
        // Just the number, as big as it goes, with the next stop under it.
        const plateH = hh >= 130 ? Math.round(clamp(hh * .16, 18, 40)) : 0;
        Object.assign(disp.style, { left: g.pad + 'px', top: g.pad + 'px', width: (w - g.pad * 2) + 'px', height: (hh - g.pad * 2 - floorH - (plateH ? 0 : 0)) + 'px' });
        plate.style.display = plateH ? '' : 'none';
        Object.assign(plate.style, { left: (btn + gap * 2) + 'px', width: (w - (btn + gap * 2) * 2) + 'px', top: (hh - floorH + (floorH - plateH) / 2) + 'px', height: plateH + 'px' });
        g.plateFs = plateH * .62;
        [frame, sill, doors, panel, speaker, railL, railR].forEach(el => el.style.display = 'none');
        g.doorX = 0; g.doorY = 0; g.doorW = w; g.doorH = hh;
      } else {
        [frame, sill, doors].forEach(el => el.style.display = '');
        plate.style.display = '';
        const side = g.wide ? Math.round(clamp(w * .2, 150, 330)) : 0;
        const colX = g.pad + side + (side ? g.pad : 0), colW = w - colX * 2;
        const dH = Math.round(clamp(hh * (g.wide ? .27 : .32), 64, 250)), plateH = Math.round(clamp(hh * .075, 22, 58));
        const dW = Math.min(colW, dH * (cells > 2 ? 3.2 : 2.6));
        Object.assign(disp.style, { left: (w - dW) / 2 + 'px', top: g.pad + 'px', width: dW + 'px', height: dH + 'px' });
        const pW = Math.min(colW, Math.max(dW, plateH * 9));
        Object.assign(plate.style, { left: (w - pW) / 2 + 'px', top: (g.pad + dH + g.pad * .6) + 'px', width: pW + 'px', height: plateH + 'px' });
        g.plateFs = plateH * .56;
        const fTop = g.pad + dH + g.pad * 1.2 + plateH, fBot = hh - floorH, fH = fBot - fTop;
        const fW = Math.min(colW, fH * .92), fX = (w - fW) / 2, bw = Math.max(6, fW * .045);
        Object.assign(frame.style, { left: fX + 'px', top: fTop + 'px', width: fW + 'px', height: fH + 'px' });
        g.doorX = fX + bw; g.doorY = fTop + bw; g.doorW = fW - bw * 2; g.doorH = fH - bw;
        Object.assign(doors.style, { left: g.doorX + 'px', top: g.doorY + 'px', width: g.doorW + 'px', height: g.doorH + 'px' });
        Object.assign(sill.style, { left: (fX - bw * .5) + 'px', top: fBot + 'px', width: (fW + bw) + 'px', height: Math.max(4, floorH * .14) + 'px' });
        const railY = fTop + fH * .52, railH = Math.max(6, hh * .014);
        const railLW = fX - g.pad * 2 - (g.wide ? 0 : 0), railRW = (g.wide ? w - g.pad * 2 - side : w - g.pad) - (fX + fW) - g.pad;
        [[railL, g.pad, railLW], [railR, fX + fW + g.pad, railRW]].forEach(([el, x, rw]) => {
          el.style.display = rw > railH * 4 ? '' : 'none';
          Object.assign(el.style, { left: x + 'px', top: railY + 'px', width: Math.max(0, rw) + 'px', height: railH + 'px' });
        });
        g.panelW = side; g.panelH = fBot - g.pad * 2;
        Object.assign(panel.style, { left: (w - g.pad - side) + 'px', top: g.pad + 'px', width: side + 'px', height: g.panelH + 'px' });
        if (g.wide) {
          const sp = Math.min(side * .5, hh * .2);
          speaker.style.display = '';
          Object.assign(speaker.style, { left: (g.pad + (side - sp) / 2) + 'px', top: (g.pad + dH * .1) + 'px', width: sp + 'px', height: sp + 'px', fontSize: (sp * .3) + 'px' });
        } else speaker.style.display = 'none';
      }
      drawAll();
    }
    function drawAll() {
      if (!dispSvg.firstChild) buildDisplay();
      showNumber(S.count); arrows(0); drawPlate(false); drawPanel(); drawRoof();
      setRoof(S.count === S.goal ? 'full' : 'closed');
      if (S.count === S.goal) reward.classList.remove('pop');
      showMusic();
    }

    // ---- Sounds ----
    function ding(kind) {
      if (kind === 'up') C.snd.bell(1318.5, { vol: .09, dur: 1.6 });
      else if (kind === 'down') { C.snd.bell(1046.5, { vol: .07, dur: 1.1 }); C.snd.bell(1046.5, { vol: .06, dur: 1.1, at: .22 }); }
      else if (kind === 'stop') { C.snd.bell(1318.5, { vol: .09, dur: 1.6 }); C.snd.bell(1046.5, { vol: .09, dur: 1.8, at: .32 }); }
    }
    function whoosh(dir) { C.snd.noise({ type: 'lowpass', freq: dir > 0 ? 260 : 340, freq2: dir > 0 ? 520 : 200, q: .6, dur: .42, vol: .035, attack: .15 }); }
    function party() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.tone({ f, type: 'triangle', at: i * .11, dur: .5, vol: .07 }));
      C.snd.tone({ f: 1318.5, type: 'triangle', at: .5, dur: .9, vol: .06 });
      C.snd.noise({ type: 'bandpass', freq: 1400, q: .5, dur: 1.4, vol: .05, attack: .25, at: .1 });
      for (let i = 0; i < 4; i++) C.snd.noise({ type: 'highpass', freq: 3000, dur: .06, vol: .05, at: .05 + i * .16 });
    }

    // ---- Elevator music: a soft bossa loop, made here ----
    const Muzak = {
      timer: 0, next: 0, step: 0, out: null,
      start() {
        const c = C.snd.ac(); if (!c || this.timer) return;
        this.out = c.createGain(); this.out.gain.value = 0.0001; this.out.connect(C.snd.out);
        this.out.gain.exponentialRampToValueAtTime(.55, c.currentTime + .8);
        this.next = c.currentTime + .1; this.step = 0;
        this.timer = setInterval(() => this.tick(), 60);
      },
      stop() {
        clearInterval(this.timer); this.timer = 0;
        const c = C.snd.ctx;
        if (c && this.out) { const o = this.out; o.gain.cancelScheduledValues(c.currentTime); o.gain.setValueAtTime(o.gain.value, c.currentTime); o.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .5); setTimeout(() => o.disconnect(), 700); }
        this.out = null;
      },
      tick() {
        const c = C.snd.ctx; if (!c || !this.out) return;
        const e8 = 60 / 96 / 2;
        const CH = [[164.81, 196, 246.94, 293.66], [130.81, 164.81, 196, 246.94], [174.61, 220, 261.63, 329.63], [174.61, 246.94, 329.63, 392]];
        const BASS = [[65.41, 98], [55, 82.41], [73.42, 110], [49, 73.42]];
        const MEL = [[[0, 659.25, 3], [3, 587.33, 1], [4, 659.25, 2], [6, 783.99, 2]], [[0, 523.25, 3], [3, 493.88, 1], [4, 440, 4]], [[0, 698.46, 2], [2, 659.25, 1], [3, 587.33, 1], [4, 523.25, 2], [6, 440, 2]], [[0, 493.88, 3], [3, 523.25, 1], [4, 587.33, 4]]];
        while (this.next < c.currentTime + .25) {
          const s = this.step % 32, bar = Math.floor(s / 8), e = s % 8, at = this.next - c.currentTime, o = this.out;
          if ([0, 3, 6].includes(e)) CH[bar].forEach(f => { C.snd.tone({ f, type: 'sine', at, dur: e === 6 ? .5 : .75, vol: .045, attack: .012, dest: o, loop: true }); C.snd.tone({ f: f * 2, type: 'sine', at, dur: .3, vol: .01, dest: o, loop: true }); });
          if (e === 0) C.snd.tone({ f: BASS[bar][0], type: 'triangle', at, dur: e8 * 2.6, vol: .16, attack: .01, lp: 400, dest: o, loop: true });
          if (e === 3) C.snd.tone({ f: BASS[bar][1], type: 'triangle', at, dur: e8 * 1.6, vol: .13, attack: .01, lp: 400, dest: o, loop: true });
          if (e === 4) C.snd.tone({ f: BASS[bar][1], type: 'triangle', at, dur: e8 * 2.6, vol: .13, attack: .01, lp: 400, dest: o, loop: true });
          if (e === 7) C.snd.tone({ f: BASS[bar][0], type: 'triangle', at, dur: e8 * .9, vol: .1, attack: .01, lp: 400, dest: o, loop: true });
          C.snd.noise({ type: 'highpass', freq: 7000, dur: .035, vol: e % 2 ? .012 : .022, at, dest: o, loop: true });
          MEL[bar].forEach(([b, f, d]) => { if (b === e) C.snd.tone({ f, type: 'sine', at, dur: d * e8 + .5, vol: .05, attack: .01, dest: o, loop: true }); });
          this.next += e8; this.step++;
        }
      }
    };
    // It starts with the first tap here, and plays on while another device takes steps.
    function playMusic() { if (music && C.soundOn()) Muzak.start(); else Muzak.stop(); }
    function showMusic() { speaker.classList.toggle('on', music && C.soundOn()); speaker.setAttribute('aria-pressed', String(music)); }
    speaker.setAttribute('aria-label', t('elevator.music'));
    speaker.addEventListener('click', () => { music = !music; showMusic(); playMusic(); Board21.live.show({ music }); });
    // (Two live devices: the same music button on both, and the music where the sound is.)
    Board21.on('show', v => { if (v && typeof v.music === 'boolean' && v.music !== music) { music = v.music; showMusic(); playMusic(); } });
    Board21.live.show({ music });

    // ---- Moving ----
    let rideT = 0;
    function travel(dir) {
      clearTimeout(rideT);
      arrows(dir);
      disp.classList.remove('flick'); void disp.offsetWidth; disp.classList.add('flick');
      showNumber(S.count);
      if (!S.rm) {
        document.querySelectorAll('.slab').forEach(sl => sl.animate(dir > 0 ? [{ top: '-30%' }, { top: '125%' }] : [{ top: '125%' }, { top: '-30%' }], { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)' }));
        win.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${dir > 0 ? 1.5 : -1.5}px)` }, { transform: 'translateY(0)' }], { duration: 480, easing: 'ease-in-out' });
      }
      whoosh(dir); playMusic();
      const here = stops.find(l => l.floor === S.count);
      rideT = setTimeout(() => { ding(here && dir > 0 ? 'stop' : dir > 0 ? 'up' : 'down'); arrows(0); }, S.rm ? 0 : 380);
      drawPlate(!!here);
      drawPanel();
      C.busy(520);
    }
    async function arrive() {
      const gg = C.gen();
      travel(1);
      C.busy(3000);
      if (S.rm) { setRoof('full'); drawRoof(); party(); C.showAgain(0); return; }
      await sleep(700);
      if (gg !== C.gen()) return;
      roof.style.transition = 'none';
      setRoof('closed'); roof.classList.add('shown'); roof.style.clipPath = doorRect();
      void roof.offsetWidth;
      doors.classList.add('open'); roofOpen = true;
      C.snd.noise({ type: 'lowpass', freq: 500, q: .5, dur: 1.1, vol: .03, attack: .3 });
      await sleep(1150);
      if (gg !== C.gen()) return;
      roof.style.transition = '';
      roof.classList.add('full');
      roof.style.clipPath = 'inset(0px 0px 0px 0px)';
      if (G.tiny) roof.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'ease-out' });
      reward.classList.remove('pop'); void reward.offsetWidth; reward.classList.add('pop');
      party();
      C.showAgain(900);
    }
    async function rideDown(from) {
      // Ride again: back to the lobby, counting down fast.
      const gg = C.gen();
      roof.style.transition = 'none';
      setRoof('closed');
      void roof.offsetWidth; roof.style.transition = '';
      if (S.rm) { drawAll(); return; }
      C.busy(1400);
      arrows(-1);
      whoosh(-1);
      const n = from, dur = Math.min(1300, 260 + n * 40);
      const t0 = performance.now();
      await new Promise(res => {
        const tick = now => {
          if (gg !== C.gen()) return res();
          const k = Math.min(1, (now - t0) / dur), v = Math.round(n * (1 - C.ease.inOut(k)));
          showNumber(v);
          if (k < 1) requestAnimationFrame(tick); else res();
        };
        requestAnimationFrame(tick);
      });
      if (gg !== C.gen()) return;
      ding('down');
      drawAll();
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { rideDown(o.from); return; }
        if (o.instant || o.dir === 0) { drawAll(); return; }
        if (o.dir > 0 && o.to === S.goal) { arrive(); return; }
        if (o.dir < 0 && o.from === S.goal) { roof.style.transition = 'none'; setRoof('closed'); void roof.offsetWidth; roof.style.transition = ''; }
        travel(o.dir);
      },
      bump(dir) { if (dir > 0 && S.count === S.goal) party(); },
      sound() { showMusic(); playMusic(); },
      theme() { drawRoof(); },
      motion() { drawAll(); },
      state() { return { music, roofOpen, stops: stops.map(l => [l.floor, l.text]), wide: G.wide, tiny: G.tiny }; }
    };
  }
});
