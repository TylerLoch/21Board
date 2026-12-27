/*
 * Clear the storm.
 * A grumpy storm sits over a little town. The houses wear umbrellas, and their windows are sleepy eyes.
 * Each tap, a gust blows one rain cloud off to the right. It turns white and goes "oh!" on its way out, and its
 * rain goes with it. The sky brightens, and the sun glows behind what's left. A house wakes up when the rain over
 * it stops. Clouds leave from the far side first, so the clear sky grows toward the sun and how much is left reads
 * at a glance. The last cloud is the big grumpy one over the sun. It gets more worried with each step. One step
 * before the goal the sun rims it in gold. The last tap: it shivers, stops raining, turns white, and smiles. The sun
 * bursts out, and the happy cloud floats to the middle and becomes a sign with the reward. A rainbow draws
 * behind it, the houses toss their umbrellas in the air like hats, hop, and look up. Flowers pop, and the puddles
 * show the rainbow. Again rolls the clouds back in.
 * Shrinking: the town is three to seven big houses, never a detailed street. Pupils drop out in small windows.
 * A tall window stands the rainbow on legs so it still frames the sign.
 * Stillness: rain moves for a few seconds after each tap, then holds still. Reduce motion keeps it still always.
 */
Carrots.mode({
  key: 'clear-the-storm',
  css: `
    /* ---- Clear the storm ---- */
    :root { --words: #1e2b45; --count-c: #34302a; --gust: rgba(255, 255, 255, .95); }
    :root[data-dark="1"] { --count-c: #f1ebde; --gust: rgba(226, 235, 250, .85); }
    #win { background: #9aa4b2; }
    :root[data-dark="1"] #win { background: #1b222d; }
    #art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #words {
      position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box;
      color: var(--words); font-weight: 850; line-height: 1.04; letter-spacing: -.01em; overflow: hidden; pointer-events: none;
      overflow-wrap: normal; word-break: normal; text-wrap: balance;
    }
    #words[hidden], #count[hidden] { display: none; }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; font-weight: 800; color: var(--count-c); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    .cl { transform-box: view-box; transform-origin: 0 0; }
    .hb, .flower { transform-box: fill-box; transform-origin: 50% 100%; }
    .can { transform-box: fill-box; transform-origin: 50% 0; }
    .umb { transform-box: fill-box; transform-origin: 50% 60%; }
    .lid { transform-box: fill-box; transform-origin: 50% 0; }
    .rays, .disc, .ring { transform-box: fill-box; transform-origin: center; }
    .tr { transition: fill .8s ease, opacity .6s ease, transform .6s cubic-bezier(.3, .7, .3, 1); }
    #skyG stop { transition: stop-color .9s ease; }
    #art.notr *, #art.notr stop { transition: none !important; }
    body.rm #win *, body.rm #win stop { transition: none !important; animation: none !important; }
  `,
  html: `
    <svg id="art" aria-hidden="true"></svg>
    <div id="words" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: mk, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('art'), wordsEl = $('words'), row = $('row'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const f3 = v => (Math.round(v * 1000) / 1000).toString();
    const TAN = Math.tan(14 * Math.PI / 180);
    let G = null, P = null, E = {}, CL = [], HS = [], cleared = false;
    const seed = 7;   // the same town every time, on every device
    let turn = 0;     // goes up at each redraw: an ending that still plays stops
    let rainAnims = [], rainT = 0;

    // ---- Colors ----
    const hexv = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const A = hexv(a), B = hexv(b); k = clamp(k, 0, 1); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const WALLS = ['#f6a69c', '#ffd679', '#8fd5c6', '#b8a7ee', '#f8b67c', '#9ec9f4', '#cde38c'];
    const ROOFS = ['#c9544a', '#d6902a', '#2e9c88', '#7a5fc8', '#d4782b', '#3e7ec8', '#7ca63a'];
    const UMBS = [['#ff5a6e', '#ff95a2'], ['#3d9bff', '#86c2ff'], ['#ffc23a', '#ffdc85'], ['#8e6bff', '#b8a2ff'], ['#2fc3a2', '#86e3cd'], ['#ff8a3d', '#ffb787'], ['#e95bd6', '#f4a3ea']];
    const RBC = ['#ff4b4b', '#ff9636', '#ffd935', '#47cf6f', '#33b2ff', '#5868ff', '#a258ff'];
    const FLOW = ['#ff6b8b', '#ffd23f', '#ffffff', '#b28dff', '#ff9f43'];
    function palette() {
      return C.dark() ? {
        storm: ['#121720', '#1b222d', '#283040'], clear: ['#172e66', '#40488f', '#e48f6b'],
        cloud: '#465062', line: '#1c222c', hi: '#5a6579', boss: '#323a4a', bossLine: '#10141b', bossHi: '#414a5d', rim: '#ffb84d',
        white: '#f7f4ee', whiteLine: '#98a5bb', whiteHi: '#ffffff', rain: '#a8bbdb', rainOp: .6,
        grass: '#3c7a3c', street: '#30333b', wet: '#25282f', edge: '#17191e', dim: '#20252e', dimK: .5,
        wallTo: '#1b1e26', wallK: .3, glass: '#ffcf5a', frame: '#e7e0d2', pupil: '#2a2633', face: '#1c2130',
        glow: '#ffc874', puddle: '#22324a', ring: '#7f93b4', sunA: '#fff0a0', sunB: '#ffb02e', ray: '#ffc94a'
      } : {
        storm: ['#7a8597', '#949eae', '#b4bbc6'], clear: ['#3591e4', '#6db8f2', '#c6e9ff'],
        cloud: '#a3acba', line: '#66707f', hi: '#c4cbd5', boss: '#747f92', bossLine: '#454f62', bossHi: '#8e98a9', rim: '#ffcf4a',
        white: '#ffffff', whiteLine: '#b6c3d6', whiteHi: '#ffffff', rain: '#f2f7fd', rainOp: .85,
        grass: '#78bd55', street: '#d6d0c3', wet: '#b3aea4', edge: '#958f82', dim: '#6f7887', dimK: .45,
        wallTo: '#000000', wallK: 0, glass: '#ffe7a0', frame: '#ffffff', pupil: '#2a2633', face: '#2b3141',
        glow: '#fff0a8', puddle: '#8ea2b8', ring: '#dfe8f3', sunA: '#fff6b8', sunB: '#ffc23a', ray: '#ffd54f'
      };
    }

    // ---- Where everything goes ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const g = { w, h: hh, btn, gap };
      // The street along the bottom holds the count and the window's buttons.
      g.rowH = Math.round(clamp(hh >= 300 ? Math.max(hh * .1, btn + 10) : Math.max(hh * .13, btn + 4), 20, 100));
      g.streetTop = hh - g.rowH;
      // A few big houses, never a detailed town: three in small windows, up to seven on a big board.
      const t0 = clamp(hh * (hh < 250 ? .3 : .24), 34, 210);
      g.nH = clamp(Math.round(w / (t0 * 1.15)), 3, w < 300 ? 3 : 7);
      g.slotW = w / g.nH;
      g.u = Math.min(t0, g.slotW * 1.1);
      g.grassH = Math.round(clamp(g.u * .16, 6, 34));
      g.baseY = g.streetTop - g.grassH;
      g.townTop = g.baseY - g.u;
      // The sun hides in the top left corner, behind the big storm cloud.
      const sr = clamp(Math.min(w * .065, g.townTop * .15), 9, 70);
      g.sun = { x: sr * 1.75 + 2, y: sr * 1.75 + 2, r: sr };
      // At the goal the storm cloud becomes a sign with the reward, just above the houses. The rainbow arcs over it.
      const cx = w / 2, cy = g.baseY;
      const swMax = Math.max(40, Math.min(w * .6, (g.townTop - 10) / .5, 860));
      const RoMax = Math.max(20, Math.min(cy - 6, Math.hypot(cx - g.sun.x, cy - g.sun.y) - sr * 1.8));
      const need = sw => { const top = g.townTop - 8 - .5 * sw; return Math.max(cy - top, Math.hypot(.37 * sw, cy - top - .19 * sw)); };
      let sw = swMax;
      const floor = swMax * (w < 300 || hh < 200 ? .94 : .74);
      while (sw > floor && need(sw) > RoMax * .9) sw -= 2;
      g.sign = { x: cx, y: g.townTop - 8 - .25 * sw, w: sw };
      let Ro = Math.min(RoMax, need(sw) / .77);
      g.rb = { cx, cy, Ro, band: Ro * .2, ay: cy };
      // In a tall window that arc would be flat and cut off at the sides. The rainbow stands on legs instead,
      // as wide as the window, and frames a bigger sign.
      if (Ro > w * .62) {
        Ro = w * .47;
        const Ri = Ro * .8, top = 6 + Ro;
        sw = Math.max(40, Math.min(w * .8, (g.townTop - 10) / .5, 860));
        const fits = sw => { const st = g.townTop - 8 - .5 * sw, ay = Math.max(top, st + Ri * .97); return { ok: Math.hypot(.37 * sw, ay - st - .19 * sw) <= Ri && ay - st <= Ri * 1.02, ay }; };
        while (sw > 40 && !fits(sw).ok) sw -= 2;
        g.sign = { x: cx, y: g.townTop - 8 - .25 * sw, w: sw };
        g.rb = { cx, cy, Ro, band: Ro * .2, ay: Math.min(cy, fits(sw).ay) };
      }
      // Rain
      const pw = clamp(Math.min(w, hh) * .064, 14, 52), ph = pw * 1.35;
      g.rain = { pw, ph, dx: ph * TAN, dur: clamp(ph / (hh * .9) * 1000, 70, 400), sw: Math.max(1.1, pw * .05) };
      g.clouds = bank(g, S.goal);
      g.houses = town(g);
      return g;
    }

    // One cloud for each step. The clear sky grows from the far side toward the sun.
    function bank(g, N) {
      const w = g.w, n = N - 1, r = C.rng(seed * 31 + N * 7);
      const x0 = -w * .05, x1 = w * 1.05, y0 = -g.townTop * .06, y1 = g.townTop * .5;
      const RW = x1 - x0, RH = y1 - y0;
      let cols = Math.max(1, Math.round(Math.sqrt(n * RW / (RH * 2.2)))), rows = Math.max(1, Math.ceil(n / cols));
      cols = Math.max(1, Math.ceil(n / rows));
      const cells = [];
      for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
        const off = rows > 1 ? (rr % 2 ? .22 : -.22) : 0;
        cells.push({ x: x0 + (c + .5 + off) * RW / cols + (r() - .5) * RW / cols * .22, y: y0 + (rr + .5) * RH / rows + (r() - .5) * RH / rows * .3 });
      }
      const dSun = p => Math.hypot(p.x - g.sun.x, (p.y - g.sun.y) * 1.6);
      cells.sort((a, b) => dSun(b) - dSun(a));
      cells.length = Math.max(0, n);
      const cw = Math.min(w * .8, Math.max(RW / cols * 1.5, RH / rows * 2.6));
      const list = cells.map(p => ({ x: p.x, y: p.y, w: cw * (.88 + r() * .24), flip: r() < .5, shade: r(), boss: false }));
      const bw = Math.max(g.sun.r * 4.6, Math.min(w, g.townTop * 2) * .4, Math.min(w * .2, g.townTop * .95));
      list.push({ x: g.sun.x - .04 * bw, y: g.sun.y + .02 * bw, w: bw, flip: false, shade: 0, boss: true });
      return list;
    }
    function town(g) {
      const r = C.rng(seed * 13 + g.nH), out = [];
      for (let i = 0; i < g.nH; i++) {
        out.push({ i, x: (i + .5) * g.slotW + (r() - .5) * g.slotW * .06, u: g.u * (.9 + r() * .1), v: (i + seed) % 4, c: (i * 3 + seed) % 7, uc: (i * 5 + seed + 3) % 7 });
      }
      return out;
    }

    // ---- Drawing ----
    // A cloud is drawn one unit wide, centered on (0, 0), from y -0.25 to 0.25. Its biggest puff sits at (0.04, -0.02).
    const PUFFS = [[.04, -.02, .23], [-.22, .05, .17], [.28, .07, .16], [-.39, .13, .11], [.40, .14, .10]];
    function cloudSvg(c, i) {
      const r = C.rng(seed * 101 + i * 7 + 3);
      const Pf = PUFFS.map(([x, y, rr], k) => c.boss || k === 0 ? [x, y, rr] : [x + (r() - .5) * .03, y + (r() - .5) * .02, rr * (.92 + r() * .14)]);
      const circ = Pf.map(([x, y, rr]) => `<circle cx="${f3(x)}" cy="${f3(y)}" r="${f3(rr)}"/>`).join('') + '<rect x="-.42" y=".03" width=".84" height=".22" rx=".11"/>';
      const hi = Pf.slice(0, 3).map(([x, y, rr]) => `<circle cx="${f3(x - .025)}" cy="${f3(y - .045)}" r="${f3(rr * .7)}"/>`).join('');
      const ow = clamp(c.w * .02, 1.4, 6) / c.w * 2;
      const fl = c.flip ? ' transform="scale(-1 1)"' : '';
      return `<g class="cl" data-i="${i}"><g class="o" stroke-width="${f3(ow)}" stroke-linejoin="round"${fl}>${circ}</g><g class="f"${fl}>${circ}</g><g class="hi" opacity=".55"${fl}>${hi}</g><g class="face"></g></g>`;
    }
    // Faces, in the cloud's units. F flips them with the cloud.
    function faceSvg(kind, F = 1) {
      const x = .03 * F, y = .05, sw = .017;
      const eyes = (r = .026, dx = 0, dy = 0) => `<circle cx="${f3(x - .085 + dx)}" cy="${f3(y + dy)}" r="${r}" fill="${P.face}"/><circle cx="${f3(x + .085 + dx)}" cy="${f3(y + dy)}" r="${r}" fill="${P.face}"/>`;
      const ln = d => `<path d="${d}" fill="none" stroke="${P.face}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const blush = `<ellipse cx="${f3(x - .15)}" cy="${f3(y + .05)}" rx=".04" ry=".022" fill="#ff8fa3" opacity=".7"/><ellipse cx="${f3(x + .15)}" cy="${f3(y + .05)}" rx=".04" ry=".022" fill="#ff8fa3" opacity=".7"/>`;
      const X = v => f3(x + v), Y = v => f3(y + v);
      switch (kind) {
        case 'grumpy': return eyes() + ln(`M${X(-.13)},${Y(-.075)} L${X(-.05)},${Y(-.045)} M${X(.13)},${Y(-.075)} L${X(.05)},${Y(-.045)}`) + ln(`M${X(-.055)},${Y(.085)} Q${X(0)},${Y(.045)} ${X(.055)},${Y(.085)}`);
        case 'worried': return eyes() + ln(`M${X(-.13)},${Y(-.05)} L${X(-.05)},${Y(-.075)} M${X(.13)},${Y(-.05)} L${X(.05)},${Y(-.075)}`) + ln(`M${X(-.045)},${Y(.075)} q.015,-.018 .03,0 t.03,0 t.03,0`);
        case 'nervous': return eyes(.026, .018 * F, -.006) + ln(`M${X(-.13)},${Y(-.05)} L${X(-.05)},${Y(-.08)} M${X(.13)},${Y(-.05)} L${X(.05)},${Y(-.08)}`) +
          ln(`M${X(-.045)},${Y(.08)} q.015,-.02 .03,0 t.03,0 t.03,0`) + `<path d="M${X(.2)},${Y(-.1)} q.03,.05 0,.065 q-.03,-.015 0,-.065Z" fill="#7cc4ff" stroke="${P.face}" stroke-width=".008"/>`;
        case 'oh': return eyes(.03) + `<ellipse cx="${X(0)}" cy="${Y(.075)}" rx=".026" ry=".032" fill="${P.face}"/>`;
        case 'happy': return ln(`M${X(-.115)},${Y(.012)} Q${X(-.085)},${Y(-.03)} ${X(-.055)},${Y(.012)} M${X(.055)},${Y(.012)} Q${X(.085)},${Y(-.03)} ${X(.115)},${Y(.012)}`) +
          ln(`M${X(-.06)},${Y(.06)} Q${X(0)},${Y(.125)} ${X(.06)},${Y(.06)}`) + blush;
      }
      return '';
    }
    function houseSvg(hs) {
      const u = hs.u, V = [[.58, .40, .20, 'gable'], [.46, .46, .18, 'gable'], [.66, .36, .06, 'flat'], [.56, .42, .16, 'round']][hs.v];
      const bw = V[0] * u, bh = V[1] * u, rh = V[2] * u, kind = V[3], ov = u * .045, lw = n1(Math.max(1, u * .012));
      let roof;
      if (kind === 'gable') roof = `M${n1(-bw / 2 - ov)},${n1(-bh)} L0,${n1(-bh - rh)} L${n1(bw / 2 + ov)},${n1(-bh)}Z`;
      else if (kind === 'flat') roof = `M${n1(-bw / 2 - ov * .5)},${n1(-bh + 1)} V${n1(-bh - rh)} H${n1(bw / 2 + ov * .5)} V${n1(-bh + 1)}Z`;
      else roof = `M${n1(-bw / 2 - ov * .5)},${n1(-bh + 1)} A${n1(bw / 2 + ov * .5)},${n1(rh)} 0 0 1 ${n1(bw / 2 + ov * .5)},${n1(-bh + 1)}Z`;
      const ww = bw * (hs.v === 1 ? .28 : hs.v === 2 ? .2 : .24), wh = ww * 1.08, wy = -bh * (hs.v === 1 ? .7 : .66) - wh / 2, wx = bw * (hs.v === 2 ? .25 : .23);
      const fr = Math.max(1, ww * .1), pupils = u >= 56;
      hs.wh = wh; hs.ww = ww; hs.bw = bw;
      const eye = sx => {
        const x = sx * wx - ww / 2;
        return `<rect x="${n1(x - fr)}" y="${n1(wy - fr)}" width="${n1(ww + fr * 2)}" height="${n1(wh + fr * 2)}" rx="${n1(fr * 1.4)}" fill="${P.frame}"/>` +
          `<rect x="${n1(x)}" y="${n1(wy)}" width="${n1(ww)}" height="${n1(wh)}" rx="${n1(fr * .7)}" fill="${P.glass}"/>` +
          (pupils ? `<circle class="pupil tr" cx="${n1(sx * wx)}" cy="${n1(wy + wh / 2)}" r="${n1(ww * .2)}" fill="${P.pupil}"/>` : '') +
          `<rect class="lid tr" x="${n1(x - .4)}" y="${n1(wy - .4)}" width="${n1(ww + .8)}" height="${n1(wh + .8)}"/>`;
      };
      const dw = bw * (hs.v === 2 ? .2 : .24), dh = bh * .38;
      const door = `<path class="door tr" d="M${n1(-dw / 2)},0 V${n1(-dh + dw / 2)} A${n1(dw / 2)},${n1(dw / 2)} 0 0 1 ${n1(dw / 2)},${n1(-dh + dw / 2)} V0Z"/>` +
        (u >= 56 ? `<circle cx="${n1(dw * .24)}" cy="${n1(-dh * .42)}" r="${n1(Math.max(.9, dw * .07))}" fill="#ffd36b"/>` : '');
      const blush = pupils ? `<g class="blush tr" opacity="0"><ellipse cx="${n1(-wx - ww * .15)}" cy="${n1(wy + wh * 1.3)}" rx="${n1(ww * .3)}" ry="${n1(ww * .16)}" fill="#ff7b93" opacity=".6"/><ellipse cx="${n1(wx + ww * .15)}" cy="${n1(wy + wh * 1.3)}" rx="${n1(ww * .3)}" ry="${n1(ww * .16)}" fill="#ff7b93" opacity=".6"/></g>` : '';
      // The umbrella hat, just above the roof.
      const [ua, ub] = UMBS[hs.uc];
      const cw = clamp(bw * 1.3, u * .6, Math.min(u * .84, G.slotW * .94)), ch = u * .2, a = cw / 2;
      const cb = -(bh + rh) - u * .12, ct = cb - ch, k = 4;
      let can = `M${n1(-a)},${n1(cb)} A${n1(a)},${n1(ch)} 0 0 1 ${n1(a)},${n1(cb)}`;
      const jx = j => a - j * 2 * a / k;
      for (let j = 0; j < k; j++) can += ` Q${n1((jx(j) + jx(j + 1)) / 2)},${n1(cb + ch * .3)} ${n1(jx(j + 1))},${n1(cb)}`;
      let panels = '';
      [1, 3].forEach(j => { panels += `<path d="M0,${n1(ct)} L${n1(jx(j))},${n1(cb)} Q${n1((jx(j) + jx(j + 1)) / 2)},${n1(cb + ch * .3)} ${n1(jx(j + 1))},${n1(cb)}Z" fill="${ub}"/>`; });
      const umb = `<g class="umb"><line x1="0" y1="${n1(ct)}" x2="0" y2="${n1(-(bh + rh) + u * .03)}" stroke="#5b4636" stroke-width="${n1(Math.max(1.2, u * .022))}" stroke-linecap="round"/>` +
        `<g class="can"><path d="${can}Z" fill="${ua}"/>${panels}<path d="${can}Z" fill="none" stroke="${mix(ua, '#000000', .3)}" stroke-width="${lw}" stroke-linejoin="round"/>` +
        `<circle cx="0" cy="${n1(ct)}" r="${n1(Math.max(1.2, u * .02))}" fill="#5b4636"/></g></g>`;
      hs.roofTop = bh + rh; hs.canTop = -ct;
      return `<g class="house" transform="translate(${n1(hs.x)} ${n1(G.baseY)})"><g class="hb">${umb}` +
        `<path class="roof tr" d="${roof}" stroke-width="${lw}" stroke-linejoin="round"/>` +
        `<rect class="wall tr" x="${n1(-bw / 2)}" y="${n1(-bh)}" width="${n1(bw)}" height="${n1(bh)}" stroke-width="${lw}"/>` +
        door + eye(-1) + eye(1) + blush + '</g></g>';
    }
    function flowerSvg(x, y, fr, c) {
      let p = '';
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; p += `<circle cx="${n1(Math.cos(a) * fr * .5)}" cy="${n1(-fr * 1.4 + Math.sin(a) * fr * .5)}" r="${n1(fr * .42)}" fill="${c}"/>`; }
      return `<g transform="translate(${n1(x)} ${n1(y)})"><g class="flower"><path d="M0,0 V${n1(-fr * 1.3)}" stroke="#3f8f3a" stroke-width="${n1(Math.max(1, fr * .18))}" stroke-linecap="round"/>${p}<circle cx="0" cy="${n1(-fr * 1.4)}" r="${n1(fr * .32)}" fill="#ffb21e"/></g></g>`;
    }

    function build() {
      P = palette();
      const g = G, w = g.w, hh = g.h, sun = g.sun, sr = sun.r, rb = g.rb, R = g.rain;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      let rays = '';
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, a1 = a - .14, a2 = a + .14, r1 = sr * 1.18, r2 = sr * 1.62;
        rays += `<path d="M${n1(Math.cos(a1) * r1)},${n1(Math.sin(a1) * r1)} L${n1(Math.cos(a) * r2)},${n1(Math.sin(a) * r2)} L${n1(Math.cos(a2) * r1)},${n1(Math.sin(a2) * r1)}Z"/>`;
      }
      const sface = `<path d="M${n1(-.46 * sr)},${n1(-.06 * sr)} q${n1(.15 * sr)},${n1(-.18 * sr)} ${n1(.3 * sr)},0 M${n1(.16 * sr)},${n1(-.06 * sr)} q${n1(.15 * sr)},${n1(-.18 * sr)} ${n1(.3 * sr)},0 M${n1(-.3 * sr)},${n1(.24 * sr)} q${n1(.3 * sr)},${n1(.3 * sr)} ${n1(.6 * sr)},0" fill="none" stroke="#b5651d" stroke-width="${n1(Math.max(1.2, sr * .09))}" stroke-linecap="round"/>` +
        `<ellipse cx="${n1(-.58 * sr)}" cy="${n1(.2 * sr)}" rx="${n1(.14 * sr)}" ry="${n1(.08 * sr)}" fill="#ff8a6b" opacity=".6"/><ellipse cx="${n1(.58 * sr)}" cy="${n1(.2 * sr)}" rx="${n1(.14 * sr)}" ry="${n1(.08 * sr)}" fill="#ff8a6b" opacity=".6"/>`;
      const arc = r => `M${n1(rb.cx - r)},${n1(rb.cy)} V${n1(rb.ay)} A${n1(r)},${n1(r)} 0 0 1 ${n1(rb.cx + r)},${n1(rb.ay)} V${n1(rb.cy)}`;
      const b7 = rb.band / 7;
      let rbs = `<path class="band" d="${arc(rb.Ro + b7 * .5)}" stroke="#ffffff" stroke-opacity=".35" stroke-width="${n1(b7 * 1.2)}" fill="none" pathLength="1"/>`;
      RBC.forEach((c, i) => { rbs += `<path class="band" d="${arc(rb.Ro - b7 * (i + .5))}" stroke="${c}" stroke-width="${n1(b7 + .8)}" fill="none" pathLength="1"/>`; });
      rbs += `<path class="band" d="${arc(rb.Ro - rb.band - b7 * .5)}" stroke="#ffffff" stroke-opacity=".3" stroke-width="${n1(b7 * 1.1)}" fill="none" pathLength="1"/>`;
      // Rain: one pattern, shown only under the clouds still in the sky.
      const streaks = `<path d="${[[.08, .05, .3], [.3, .52, .26], [.5, .16, .34], [.7, .6, .28], [.88, .3, .3]].map(([x, y, l]) => `M${n1(R.pw * x)},${n1(R.ph * y)} v${n1(R.ph * l)}`).join(' ')}" stroke="${P.rain}" stroke-opacity="${P.rainOp}" stroke-width="${n1(R.sw)}" stroke-linecap="round"/>`;
      let masks = '', clouds = '';
      g.clouds.forEach((c, i) => {
        const top = c.y + c.w * .1, hw = c.w * .33, bot = g.baseY, dx = (bot - top) * TAN;
        c.rx0 = c.x - hw + dx; c.rx1 = c.x + hw + dx;
        masks += `<polygon class="rc" data-i="${i}" points="${n1(c.x - hw)},${n1(top)} ${n1(c.x + hw)},${n1(top)} ${n1(c.x + hw + dx)},${n1(bot)} ${n1(c.x - hw + dx)},${n1(bot)}" fill="#fff"/>`;
        clouds += cloudSvg(c, i);
      });
      // Puddles and flowers in the grass, when there's room.
      let puddles = '', flowers = '';
      if (g.grassH >= 12) {
        for (let i = 1; i < g.nH; i += 2) {
          const x = i * g.slotW, rx = g.slotW * .17, ry = g.grassH * .22, y = g.baseY + g.grassH * .55;
          puddles += `<g><clipPath id="pc${i}"><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}"/></clipPath>` +
            `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${P.puddle}"/>` +
            `<g clip-path="url(#pc${i})"><g class="prb tr" opacity="0">${RBC.map((c, k) => `<ellipse cx="${n1(x)}" cy="${n1(y + ry * 1.6)}" rx="${n1(rx * (1.05 - k * .09))}" ry="${n1(ry * (2.2 - k * .17))}" fill="none" stroke="${c}" stroke-width="${n1(Math.max(1, ry * .17))}"/>`).join('')}</g>` +
            `<g class="rip"><ellipse cx="${n1(x - rx * .3)}" cy="${n1(y)}" rx="${n1(rx * .28)}" ry="${n1(ry * .32)}" fill="none" stroke="${P.ring}" stroke-width="1" opacity=".8"/><ellipse cx="${n1(x + rx * .35)}" cy="${n1(y + ry * .1)}" rx="${n1(rx * .18)}" ry="${n1(ry * .22)}" fill="none" stroke="${P.ring}" stroke-width="1" opacity=".6"/></g></g></g>`;
        }
      }
      if (g.grassH >= 10) {
        const fr = g.grassH * .3;
        g.houses.forEach((hs, i) => [-1, 1].forEach((sd, j) => {
          const x = hs.x + sd * hs.u * .38;
          if (x > fr * 2 && x < w - fr * 2) flowers += flowerSvg(x, g.baseY + g.grassH * .45, fr, FLOW[(i * 2 + j) % FLOW.length]);
        }));
      }
      const houses = g.houses.map(houseSvg).join('');
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></linearGradient>
          <radialGradient id="glowG"><stop offset="0" stop-color="${P.glow}" stop-opacity=".95"/><stop offset=".35" stop-color="${P.glow}" stop-opacity=".45"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient>
          <radialGradient id="discG" cx="40%" cy="38%" r="70%"><stop offset="0" stop-color="${P.sunA}"/><stop offset="1" stop-color="${P.sunB}"/></radialGradient>
          <pattern id="rainP" width="${n1(R.pw)}" height="${n1(R.ph)}" patternUnits="userSpaceOnUse" patternTransform="skewX(14)">${streaks}</pattern>
          <mask id="rainM" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${hh}">${masks}</mask>
        </defs>
        <rect width="${w}" height="${hh}" fill="url(#skyG)"/>
        <g id="sun" transform="translate(${n1(sun.x)} ${n1(sun.y)})">
          <circle id="glow" class="tr" r="${n1(sr * 3.6)}" fill="url(#glowG)"/>
          <g class="rays" fill="${P.ray}" style="display:none">${rays}</g>
          <g class="disc"><circle r="${n1(sr)}" fill="url(#discG)"/>${sface}</g>
          <circle class="ring" r="${n1(sr)}" fill="none" stroke="#fff" stroke-width="${n1(Math.max(2, sr * .12))}" opacity="0"/>
        </g>
        <g id="rb" style="display:none">${rbs}</g>
        <g mask="url(#rainM)"><g id="fall"><rect x="${n1(-R.pw * 2 - R.dx * 2)}" y="${n1(-R.ph * 2)}" width="${n1(w + R.pw * 4 + R.dx * 4)}" height="${n1(g.baseY + R.ph * 3)}" fill="url(#rainP)"/></g></g>
        <rect id="grass" class="tr" x="0" y="${n1(g.baseY - g.u * .03)}" width="${w}" height="${n1(g.streetTop - g.baseY + g.u * .03 + 1)}"/>
        <g id="puddles">${puddles}</g>
        <g id="town">${houses}</g>
        <g id="flowers" style="display:none">${flowers}</g>
        <rect id="street" class="tr" x="0" y="${n1(g.streetTop)}" width="${w}" height="${n1(g.rowH)}"/>
        <rect x="0" y="${n1(g.streetTop)}" width="${w}" height="${n1(Math.max(2, g.rowH * .07))}" fill="${P.edge}"/>
        <g id="clouds">${clouds}</g>
        <g id="fx"></g>`;
      ['sun', 'glow', 'rb', 'fall', 'grass', 'street', 'clouds', 'fx', 'flowers', 'puddles'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.stops = [...svg.querySelectorAll('#skyG stop')];
      E.rays = svg.querySelector('#sun .rays'); E.disc = svg.querySelector('#sun .disc'); E.ring = svg.querySelector('#sun .ring');
      E.bands = [...svg.querySelectorAll('#rb .band')];
      CL = g.clouds.map((c, i) => {
        const el = svg.querySelector(`.cl[data-i="${i}"]`);
        return Object.assign(c, { i, el, o: el.querySelector('.o'), f: el.querySelector('.f'), hi: el.querySelector('.hi'), face: el.querySelector('.face'), rainEl: svg.querySelector(`.rc[data-i="${i}"]`) });
      });
      HS = g.houses.map((hs, i) => {
        const el = svg.querySelectorAll('#town .house')[i];
        return Object.assign(hs, { el, hb: el.querySelector('.hb'), wall: el.querySelector('.wall'), roof: el.querySelector('.roof'), door: el.querySelector('.door'), lids: [...el.querySelectorAll('.lid')], pupils: [...el.querySelectorAll('.pupil')], blush: el.querySelector('.blush'), can: el.querySelector('.can'), umb: el.querySelector('.umb') });
      });
      rainAnims = [];
    }

    // ---- State to picture ----
    const T = (x, y, w, rot = 0, sy) => `translate(${n1(x)}px, ${n1(y)}px) scale(${w.toFixed(2)}, ${(sy || w).toFixed(2)}) rotate(${n1(rot)}deg)`;
    const done = () => S.count >= S.goal;
    const skyK = () => done() ? 1 : .68 * S.count / S.goal;
    const present = c => c.boss ? S.count < S.goal : c.i >= S.count;
    const bossMood = () => S.count === S.goal - 1 && S.count > 0 ? 'nervous' : S.count / S.goal >= .45 ? 'worried' : 'grumpy';
    function kill(c) {
      c.el.getAnimations({ subtree: true }).forEach(a => a.cancel());
      c.rainEl.getAnimations().forEach(a => a.cancel());
    }
    function paintCloud(c, kind) {
      const k = kind === 'white' ? [P.white, P.whiteLine, P.whiteHi] : kind === 'boss' ? [P.boss, P.bossLine, P.bossHi] : [mix(P.cloud, P.line, c.shade * .2), P.line, P.hi];
      c.f.style.fill = k[0]; c.o.style.fill = k[1]; c.o.style.stroke = k[1]; c.hi.style.fill = k[2];
      if (kind === 'boss' && S.count === S.goal - 1 && S.count > 0) c.o.style.stroke = P.rim;
    }
    function placeCloud(c) {
      kill(c);
      const on = present(c);
      c.el.style.display = c.boss || on ? '' : 'none';
      if (c.boss && !on) {
        const s = G.sign;
        c.el.style.transform = T(s.x, s.y, s.w);
        paintCloud(c, 'white');
        c.face.innerHTML = '';
      } else {
        c.el.style.transform = T(c.x, c.y, c.w);
        paintCloud(c, c.boss ? 'boss' : 'cloud');
        c.face.innerHTML = c.boss ? faceSvg(bossMood()) : '';
      }
      c.rainEl.style.opacity = on ? '1' : '0';
    }
    function setSky(k) { E.stops.forEach((st, i) => { st.style.stopColor = mix(P.storm[i], P.clear[i], k); }); }
    function setSun() {
      const d = done();
      E.glow.style.opacity = d ? '1' : (.15 + .6 * S.count / S.goal).toFixed(3);
      E.rays.style.display = d ? '' : 'none';
    }
    function setTown(k, keepUmb) {
      const d = done(), p = S.count / S.goal, dim = P.dimK * (1 - k);
      HS.forEach(hs => {
        // A house wakes up when the rain over it stops.
        const x0 = hs.x - hs.bw / 2, x1 = hs.x + hs.bw / 2;
        hs.wet = !d && CL.some(c => present(c) && Math.min(x1, c.rx1) - Math.max(x0, c.rx0) > hs.bw * .3);
        const wall = mix(WALLS[hs.c], P.wallTo, P.wallK), roof = mix(ROOFS[hs.c], P.wallTo, P.wallK * .6), line = mix(roof, '#000000', .3);
        hs.wall.style.fill = mix(wall, P.dim, dim); hs.wall.style.stroke = mix(line, P.dim, dim);
        hs.roof.style.fill = mix(roof, P.dim, dim); hs.roof.style.stroke = mix(line, P.dim, dim);
        hs.door.style.fill = mix(mix(roof, '#000000', .18), P.dim, dim);
        hs.lids.forEach(l => { l.style.fill = mix(roof, P.dim, dim); l.style.transform = `scaleY(${d ? 0 : hs.wet ? (.62 - .3 * p).toFixed(3) : .14})`; });
        const look = Math.sign(G.w / 2 - hs.x) * hs.ww * .12;
        hs.pupils.forEach(pp => { pp.style.transform = d ? `translate(${n1(look)}px, ${n1(-hs.wh * .2)}px)` : hs.wet ? `translate(0px, ${n1(hs.wh * .17)}px)` : `translate(${n1(look * .6)}px, ${n1(-hs.wh * .06)}px)`; });
        if (hs.blush) hs.blush.style.opacity = d ? '1' : '0';
        if (!keepUmb) { hs.umb.getAnimations().forEach(a => a.cancel()); hs.umb.style.display = d ? 'none' : ''; }
      });
      E.grass.style.fill = mix(P.grass, P.dim, dim);
      E.street.style.fill = d ? P.street : mix(P.wet, P.street, k * .6);
      svg.querySelectorAll('.prb').forEach(e => e.style.opacity = d ? '1' : '0');
      svg.querySelectorAll('.rip').forEach(e => e.style.display = d ? 'none' : '');
      E.flowers.style.display = d ? '' : 'none';
    }
    function setRainbow(on) {
      E.rb.style.display = on ? '' : 'none';
      E.bands.forEach(b => { b.getAnimations().forEach(a => a.cancel()); b.removeAttribute('stroke-dasharray'); });
    }
    // The words show once the sign is in place, never in the empty sky while the storm is still leaving.
    function setWords() {
      const s = G.sign, on = cleared;
      wordsEl.hidden = !on;
      if (!on) return;
      wordsEl.textContent = C.reward();
      Object.assign(wordsEl.style, { left: n1(s.x - .34 * s.w) + 'px', top: n1(s.y - .06 * s.w) + 'px', width: n1(.68 * s.w) + 'px', height: n1(.26 * s.w) + 'px' });
      // Short words read best on one line. Long ones wrap.
      const max = Math.min(s.w * .2, 150);
      wordsEl.style.whiteSpace = 'nowrap';
      const one = C.fit(wordsEl, max, 9);
      wordsEl.style.whiteSpace = '';
      const two = C.fit(wordsEl, max, 9);
      let f = two;
      if (one >= two * .72 && one >= 12) { wordsEl.style.whiteSpace = 'nowrap'; f = C.fit(wordsEl, max, 9); }
      // Too long for the sign: the shell's banner has them, and the sign stays blank.
      C.banner(f < 11);
      if (f < 11) wordsEl.hidden = true;
    }
    function syncRow() {
      const d = done();
      Object.assign(row.style, { top: G.streetTop + 'px', height: G.rowH + 'px' });
      countEl.hidden = d;
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      countEl.style.maxWidth = Math.max(40, G.w - (G.btn + G.gap + 8) * 2) + 'px';
      if (!d) C.fit(countEl, Math.min(G.rowH * .7, 72), 9);
    }
    function drawStatic() {
      turn++;
      E.fx.innerHTML = '';
      [E.rays, E.disc, E.ring].forEach(e => e.getAnimations().forEach(a => a.cancel()));
      HS.forEach(hs => hs.hb.getAnimations({ subtree: true }).forEach(a => a.cancel()));
      svg.querySelectorAll('.flower').forEach(f => f.getAnimations().forEach(a => a.cancel()));
      wordsEl.classList.remove('pop');
      cleared = done();
      const k = skyK();
      setSky(k); setSun(); setTown(k);
      CL.forEach(placeCloud);
      setRainbow(cleared);
      setWords();
      syncRow();
      if (cleared) { stopRain(); C.showAgain(0); }   // (a redraw can cut the ending short)
    }
    // Big redraws (size, theme) don't fade.
    function instant(fn) {
      svg.classList.add('notr');
      fn();
      void svg.getBoundingClientRect();
      requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.remove('notr')));
    }

    // ---- Rain moves for a few seconds after a tap, then holds still. ----
    function rainGo(ms = 4500) {
      clearTimeout(rainT);
      if (S.rm || done()) { stopRain(); return; }
      if (!rainAnims.length) {
        const R = G.rain;
        rainAnims.push(E.fall.animate([{ transform: `translate(${n1(-R.dx)}px, ${n1(-R.ph)}px)` }, { transform: 'translate(0px, 0px)' }], { duration: R.dur, iterations: Infinity }));
        svg.querySelectorAll('.rip ellipse').forEach((e, i) => {
          e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
          rainAnims.push(e.animate([{ transform: 'scale(.3)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 900, delay: i * 230, iterations: Infinity }));
        });
      } else rainAnims.forEach(a => a.play());
      rainT = setTimeout(() => rainAnims.forEach(a => a.pause()), ms);
    }
    function stopRain() {
      clearTimeout(rainT);
      rainAnims.forEach(a => a.cancel());
      rainAnims = [];
    }

    // ---- Sounds: a soft gust, and bells for the rainbow ----
    const sndBlow = () => { C.snd.noise({ type: 'bandpass', freq: 480, freq2: 2100, q: .9, dur: .5, vol: .06, attack: .12 }); C.snd.tone({ f: 620, f2: 940, type: 'triangle', dur: .1, vol: .04, at: .34 }); };
    const sndBack = () => { C.snd.noise({ type: 'bandpass', freq: 1500, freq2: 480, q: .9, dur: .4, vol: .04, attack: .08 }); C.snd.tone({ f: 520, f2: 380, type: 'triangle', dur: .12, vol: .04 }); };
    const sndRumble = () => { C.snd.noise({ type: 'lowpass', freq: 240, dur: 1.1, vol: .06, attack: .25 }); C.snd.noise({ type: 'bandpass', freq: 900, q: .6, dur: .9, vol: .02, attack: .3 }); };
    function sndGoal() {
      C.snd.noise({ type: 'bandpass', freq: 300, freq2: 2600, q: .8, dur: .8, vol: .08, attack: .2 });
      C.snd.tone({ f: 600, f2: 1500, type: 'sine', dur: .5, vol: .05, at: .7 });
      [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5].forEach((f, i) => C.snd.bell(f, { at: 1.3 + i * .13, vol: .045, dur: 1.4 }));
      [523.25, 659.25, 783.99, 1046.5].forEach(f => C.snd.bell(f, { at: 2.5, vol: .035, dur: 2.2 }));
    }

    // ---- Moving ----
    function gust(c, n = 3, big = 1) {
      if (S.rm) return;
      const L = Math.min(G.w * .75, c.w * 1.5 * big), x0 = clamp(c.x - c.w * .45 - L * .4, -20, G.w * .6), sw = clamp(c.w * .016, 1.6, 6) * big;
      for (let j = 0; j < n; j++) {
        const y = c.y + (j - (n - 1) / 2) * c.w * .11, a = c.w * .05 * (j % 2 ? 1 : -1);
        const p = mk('path', { d: `M${n1(x0)},${n1(y)} q${n1(L / 4)},${n1(-a)} ${n1(L / 2)},0 t${n1(L / 2)},0 q${n1(L * .08)},${n1(a * .9)} ${n1(-L * .03)},${n1(a * 1.4)}`, fill: 'none', style: 'stroke:var(--gust)', 'stroke-width': n1(sw), 'stroke-linecap': 'round', pathLength: '1', 'stroke-dasharray': '.42 1.6' });
        E.fx.appendChild(p);
        p.animate([{ strokeDashoffset: .42 }, { strokeDashoffset: -1.05 }], { duration: 600, delay: j * 70, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => p.remove();
      }
    }
    function blow(c) {
      if (S.rm) { placeCloud(c); return; }
      kill(c);
      c.el.style.display = '';
      c.face.innerHTML = faceSvg('oh', c.flip ? -1 : 1);
      gust(c);
      const tx = G.w + c.w * .62, ty = c.y - c.w * .12;
      const fly = c.el.animate([
        { transform: T(c.x, c.y, c.w), easing: 'cubic-bezier(.3,0,.4,1)' },
        { transform: T(c.x - c.w * .03, c.y + c.w * .01, c.w * 1.05, -2, c.w * .93), offset: .2, easing: 'cubic-bezier(.55,0,.85,.4)' },
        { transform: T(tx, ty, c.w * .8, 8) }
      ], { duration: 1000, delay: 100, fill: 'both' });
      c.f.animate([{ fill: c.f.style.fill }, { fill: P.white }], { duration: 650, delay: 320, fill: 'forwards' });
      c.o.animate([{ fill: c.o.style.fill, stroke: c.o.style.stroke }, { fill: P.whiteLine, stroke: P.whiteLine }], { duration: 650, delay: 320, fill: 'forwards' });
      c.rainEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 160, fill: 'forwards' });
      fly.onfinish = () => { if (!present(c)) { kill(c); c.el.style.display = 'none'; c.rainEl.style.opacity = '0'; c.face.innerHTML = ''; } };
    }
    function comeBack(c) {
      placeCloud(c);
      if (S.rm) return;
      c.el.animate([{ transform: T(G.w + c.w * .6, c.y - c.w * .08, c.w * .85, 6) }, { transform: T(c.x, c.y, c.w) }], { duration: 650, easing: 'cubic-bezier(.2,.7,.3,1)' });
      c.rainEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 350, fill: 'backwards' });
    }
    // The storm cloud shudders a little each time a friend leaves.
    function bossFlinch(B) {
      if (S.rm || !present(B)) return;
      B.el.animate([{ transform: T(B.x, B.y, B.w) }, { transform: T(B.x - B.w * .01, B.y, B.w * 1.03, -1.5, B.w * .97), offset: .35 }, { transform: T(B.x, B.y, B.w) }], { duration: 420, delay: 380, easing: 'ease-in-out' });
    }

    async function finale() {
      const g = C.gen(), my = turn, B = CL[CL.length - 1], stop = () => g !== C.gen() || my !== turn;
      C.busy(4400);
      stopRain();
      if (S.rm) { instant(drawStatic); sndGoal(); C.showAgain(0); return; }
      // The last gust. The storm cloud shivers.
      kill(B);
      B.face.innerHTML = faceSvg('oh');
      gust(B, 5, 1.4);
      C.snd.noise({ type: 'bandpass', freq: 300, freq2: 1800, q: .8, dur: .6, vol: .06, attack: .15 });
      const sh = [0, -1, 1, -1, 1, -.5, 0].map((d, i) => ({ transform: T(B.x + d * B.w * .015, B.y, B.w * (1 + (i % 2 ? .03 : -.015)), d * 2.5) }));
      await B.el.animate(sh, { duration: 650, easing: 'ease-in-out' }).finished.catch(() => {});
      if (stop()) return;
      // The rain stops. It turns white and smiles, and the sun bursts out.
      B.rainEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      B.f.animate([{ fill: P.boss }, { fill: P.white }], { duration: 650, fill: 'forwards' });
      B.o.animate([{ fill: P.bossLine, stroke: B.o.style.stroke }, { fill: P.whiteLine, stroke: P.whiteLine }], { duration: 650, fill: 'forwards' });
      B.hi.animate([{ fill: P.bossHi }, { fill: P.whiteHi }], { duration: 650, fill: 'forwards' });
      B.face.innerHTML = faceSvg('happy');
      setSky(1); setSun();
      E.rays.animate([{ transform: 'scale(.4) rotate(-50deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(8deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(.2,.7,.3,1)' });
      E.disc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .4 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
      E.ring.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
      sndGoal();
      await sleep(700);
      if (stop()) return;
      // The happy cloud floats to the middle and swells into the sign. A rainbow draws behind it.
      const s = G.sign;
      B.el.animate([{ transform: T(B.x, B.y, B.w) }, { transform: T(s.x, s.y - s.w * .04, s.w * 1.04, 2), offset: .75 }, { transform: T(s.x, s.y, s.w) }], { duration: 1000, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
      B.face.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 550, fill: 'forwards' });
      E.rb.style.display = '';
      E.bands.forEach((b, i) => { b.setAttribute('stroke-dasharray', '1 1'); b.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1150, delay: 350 + i * 55, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }); });
      await sleep(1000);
      if (stop()) return;
      // The sign holds the reward. The town looks up, tosses its umbrellas, and hops.
      cleared = true;
      placeCloud(B);
      setWords();
      wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop');
      setTown(1, true);
      toss();
      hop(250);
      svg.querySelectorAll('.flower').forEach((f, i) => f.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], { duration: 500, delay: 500 + i * 45, easing: 'ease-out', fill: 'backwards' }));
      C.showAgain(700);
    }
    // The houses toss their umbrellas in the air like hats.
    function toss() {
      HS.forEach((hs, i) => {
        const up = G.baseY + hs.u * 1.3, sd = i % 2 ? 1 : -1;
        const a = hs.umb.animate([
          { transform: 'translate(0px, 0px) rotate(0deg)', easing: 'cubic-bezier(.2,.8,.4,1)' },
          { transform: `translate(${n1(sd * hs.u * .06)}px, ${n1(-hs.u * .35)}px) rotate(${sd * 12}deg)`, offset: .3, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: `translate(${n1(sd * hs.u * .3)}px, ${n1(-up)}px) rotate(${sd * -30}deg)` }
        ], { duration: 1500, delay: i * 90, fill: 'forwards' });
        a.onfinish = () => { if (done()) { a.cancel(); hs.umb.style.display = 'none'; } };
      });
      C.snd.tone({ f: 700, f2: 1400, type: 'triangle', dur: .18, vol: .04 });
    }
    function hop(delay = 0) {
      if (S.rm) return;
      HS.forEach((hs, i) => hs.hb.animate([{ transform: 'none' }, { transform: `translateY(${n1(-hs.u * .09)}px) scale(.97, 1.04)`, offset: .4 }, { transform: 'translateY(0px) scale(1.03, .97)', offset: .72 }, { transform: 'none' }], { duration: 540, delay: delay + i * 85, easing: 'ease-out' }));
    }
    function rollIn() {
      C.busy(1300);
      sndRumble();
      HS.forEach((hs, i) => hs.can.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.12, .9)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 450 + i * 60, easing: 'ease-out', fill: 'backwards' }));
      CL.forEach((c, j) => {
        c.el.animate([{ transform: T(G.w + c.w * .7, c.y - c.w * .1, c.w * .9, 5) }, { transform: T(c.x, c.y, c.w) }], { duration: 750, delay: (CL.length - 1 - j) * 30, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
        c.rainEl.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 1100, fill: 'backwards' });
      });
    }

    // ---- Layout ----
    function layout(w, hh) {
      stopRain();
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', n1(Math.max(Math.min(G.gap, 4), (G.rowH - G.btn) / 2)) + 'px');
      instant(() => { build(); drawStatic(); });
      if (!done() && !S.rm) rainGo(3000);
    }

    return {
      layout,
      render(o) {
        wordsEl.classList.remove('pop');
        if (o.reason === 'again') { drawStatic(); if (!S.rm) { rollIn(); rainGo(); } return; }
        if (o.instant || o.dir === 0) {
          instant(drawStatic);
          return;
        }
        if (o.dir > 0 && o.to === S.goal) { syncRow(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); sndBack(); rainGo(); C.busy(400); return; }
        // One cloud leaves, or comes back.
        const k = skyK(), B = CL[CL.length - 1];
        setSky(k); setSun(); setTown(k); syncRow();
        if (o.dir > 0) { blow(CL[o.to - 1]); sndBlow(); bossFlinch(B); C.busy(1200); }
        else { comeBack(CL[o.to]); sndBack(); C.busy(650); }
        if (present(B)) { paintCloud(B, 'boss'); B.face.innerHTML = faceSvg(bossMood()); }
        rainGo();
      },
      bump(dir) {
        if (dir > 0 && cleared) {
          hop(0);
          C.snd.bell(1318.5, { vol: .05, dur: 1.2 }); C.snd.bell(1568, { at: .12, vol: .045, dur: 1.2 });
        }
      },
      theme() { stopRain(); instant(() => { build(); drawStatic(); }); },
      motion() { stopRain(); instant(drawStatic); },
      state() {
        return {
          clouds: CL.filter(present).length,
          shown: CL.filter(c => c.el.style.display !== 'none' && !(c.boss && !present(c))).length,
          rain: CL.filter(c => c.rainEl.style.opacity !== '0').length,
          raining: rainAnims.some(a => a.playState === 'running'),
          rainbow: E.rb.style.display !== 'none',
          sign: cleared, mood: present(CL[CL.length - 1]) ? bossMood() : 'happy',
          umbrellas: HS.length && HS[0].umb.style.display === 'none' ? 'tossed' : 'open',
          houses: HS.length, wet: HS.filter(hs => hs.wet).length, u: Math.round(G.u), signW: Math.round(G.sign.w),
          wordsPx: parseFloat(wordsEl.style.fontSize) || 0, countPx: parseFloat(countEl.style.fontSize) || 0
        };
      }
    };
  }
});
