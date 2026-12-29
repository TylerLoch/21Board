/*
 * Carrots: a second toolkit, for the modes first drawn on it (list.js, kit: true). It turns a mode of that kind into one
 * the shell plays. const K = Carrots.kit(); then return K.mode({ … }) from the mode's start.
 *
 * Such a mode draws one SVG in K.stage, with K.el, K.set, K.$, K.star, and K.textSVG, and throws confetti and the like on
 * a canvas over it, with K.burst. It returns:
 *   build(w, h)               Draw the scene from the start, at this size.
 *   show(v)                   Move it to v steps, which can be part of one.
 *   step(from, to, c, last, back)   Play a step. Await c.tween(ms, fn, ease) and c.wait(ms): both stop at once when the class
 *                             moves on, and take no time with Reduce motion.
 *   payoff(c), final()        The ending, and how it stands once it's over. Reduce motion goes straight to final().
 *   round(), enter(c)         optional. A round begins. The new round comes in.
 *   tapAt(e)                  optional. A tap in the window, before it's a step. true: it was taken.
 *   rewardBox(w, h)           optional. Where the shell's banner goes, when the reward is too long for the mode's own place.
 *   onStep()                  optional. The steps so far changed.
 * K.goal and K.at are the goal and the steps so far, and K.shown is where the drawing is.
 */
(() => {
  'use strict';
  const C = window.Carrots, { S, clamp } = C, CANCEL = { cancel: true }, NS = 'http://www.w3.org/2000/svg';

  C.kit = () => {
    const win = document.getElementById('win');
    const stage = C.h('div', { id: 'stage' }), fxCanvas = C.h('canvas', { id: 'fx', 'aria-hidden': 'true' });
    win.prepend(stage, fxCanvas);
    document.head.appendChild(C.h('style', { text: `
      #stage { position: absolute; inset: 0; }
      #stage > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
      #fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      :root[data-motion="reduce"] #stage *, :root[data-motion="reduce"] #stage { animation: none !important; transition: none !important; }` }));
    const FONT = getComputedStyle(document.body).fontFamily.replace(/"/g, '&quot;'), CANVAS_FONT = getComputedStyle(document.body).fontFamily;
    const K = {
      FONT, SVGNS: NS, stage, C, CANCEL, w: 0, h: 0, shown: 0, phase: 'rest', lerp: (a, b, t) => a + (b - a) * t, clamp,
      get dark() { return C.dark(); }, get reduce() { return S.rm; }, get goal() { return S.goal; }, get at() { return S.count; },
      reward: C.reward, rewardKey: C.rewardKey, t: C.t, num: C.num, opt: C.opt, word: C.word, round: C.round, seed: C.seed, step: C.step, setCount: C.setCount, swap: C.swap
    };

    // ---- Easing and tweens. A run dies when the class moves on, and its tweens stop at once.
    const E = K.E = {
      linear: t => t,
      out: t => 1 - Math.pow(1 - t, 3),
      out2: t => 1 - (1 - t) * (1 - t),
      in: t => t * t * t,
      in2: t => t * t,
      inOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
      sine: t => 0.5 - 0.5 * Math.cos(Math.PI * t),
      back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
      elastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1,
      bounce: t => {
        const n1 = 7.5625, d1 = 2.75;
        if (t < 1 / d1) return n1 * t * t;
        if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
        if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
        return n1 * (t -= 2.625 / d1) * t + 0.984375;
      }
    };
    const live = new Set();
    function ctx() {
      const c = { alive: true };
      c.tween = (d, fn, ez) => {
        if (!c.alive) return Promise.reject(CANCEL);
        ez = ez || E.out;
        if (K.reduce || d <= 0) { fn(1, 1); return Promise.resolve(); }
        return new Promise((res, rej) => {
          const t0 = performance.now();
          const f = now => {
            if (!c.alive) return rej(CANCEL);
            const t = clamp((now - t0) / d, 0, 1);
            fn(ez(t), t);
            if (t < 1) requestAnimationFrame(f); else res();
          };
          requestAnimationFrame(f);
        });
      };
      c.wait = ms => {
        if (!c.alive) return Promise.reject(CANCEL);
        if (K.reduce) return Promise.resolve();
        return new Promise((res, rej) => setTimeout(() => (c.alive ? res() : rej(CANCEL)), ms));
      };
      // Once the ending is over, or the class moves on: nothing of it still runs.
      c.later = (ms, fn) => { setTimeout(() => { if (c.alive) fn(); }, ms); };
      c.kill = () => { c.alive = false; live.delete(c); };
      live.add(c);
      return c;
    }
    const killAll = () => { for (const c of [...live]) c.kill(); };
    const run = async (c, fn) => { try { await fn(c); return true; } catch (e) { if (e && e.cancel) return false; throw e; } };

    // ---- Drawing
    K.el = (tag, attrs, parent) => {
      const e = document.createElementNS(NS, tag);
      if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    };
    K.set = (e, attrs) => { if (e) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    K.$ = id => document.getElementById(id);
    K.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // Lay text into a box: the biggest size that fits in at most `lines` lines. Returns { size, lines }.
    const mctx = document.createElement('canvas').getContext('2d');
    K.fitText = (text, bw, bh, o = {}) => {
      const weight = o.weight || 800, max = o.lines || 3, lh = o.lh || 1.12;
      const words = String(text).trim().split(/\s+/).filter(Boolean);
      let lo = o.min || 6, hi = Math.max(lo, o.maxSize || bh), best = null;
      const layout = size => {
        mctx.font = weight + ' ' + size + 'px ' + CANVAS_FONT;
        const lines = [];
        let cur = '';
        for (const w of words) {
          const tryL = cur ? cur + ' ' + w : w;
          if (mctx.measureText(tryL).width <= bw || !cur) cur = tryL; else { lines.push(cur); cur = w; }
        }
        if (cur) lines.push(cur);
        const widest = Math.max(0, ...lines.map(l => mctx.measureText(l).width));
        return { ok: lines.length <= max && widest <= bw && lines.length * size * lh <= bh, lines };
      };
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2, r = layout(mid);
        if (r.ok) { best = { size: mid, lines: r.lines }; lo = mid; } else hi = mid;
      }
      return best || { size: lo, lines: layout(lo).lines };
    };
    // An SVG <text> centred on (cx, cy) inside a box. A long text takes one line more when that makes it bigger.
    K.textSVG = (text, cx, cy, bw, bh, o = {}) => {
      let f = K.fitText(text, bw, bh, o);
      if (o.lines) { const g = K.fitText(text, bw, bh, Object.assign({}, o, { lines: o.lines + 1 })); if (g.size > f.size * 1.25) f = g; }
      // (A mode's own label can have the same words, such as Rocket's first station. Labels set their own weight.)
      if (text === K.reward() && !o.weight) { C.banner(f.size < 11); if (f.size < 11) return ''; }   // (too small to read here: the shell's banner has it)
      const lh = o.lh || 1.12, n = f.lines.length, top = cy - (n - 1) * f.size * lh / 2;
      const fill = o.fill || '#3a2a1e', stroke = o.stroke ? ` stroke="${o.stroke}" stroke-width="${f.size * (o.sw || 0.16)}" paint-order="stroke" stroke-linejoin="round"` : '';
      const sp = f.lines.map((l, i) => `<tspan x="${cx}" y="${top + i * f.size * lh}">${K.esc(l)}</tspan>`).join('');
      return `<text class="${o.cls || ''}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="${o.weight || 800}" font-size="${f.size}" fill="${fill}"${stroke}>${sp}</text>`;
    };
    // A five-point star path.
    K.star = (cx, cy, r, ri, rot) => {
      ri = ri || r * 0.45; rot = rot || -Math.PI / 2;
      let d = '';
      for (let i = 0; i < 10; i++) {
        const a = rot + i * Math.PI / 5, rr = i % 2 ? ri : r;
        d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2);
      }
      return d + 'Z';
    };
    // A seeded random, so a picture looks the same at every size.
    K.rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };

    // ---- Particles, on a canvas over the window
    const FX = K.FX = { parts: [], running: false, cx: fxCanvas.getContext('2d'), dpr: 1 };
    FX.resize = (w, h) => {
      FX.dpr = Math.min(2, C.dpr());
      fxCanvas.width = Math.round(w * FX.dpr); fxCanvas.height = Math.round(h * FX.dpr);
      FX.clear();
    };
    FX.clear = () => { FX.parts = []; FX.cx.setTransform(1, 0, 0, 1, 0, 0); FX.cx.clearRect(0, 0, fxCanvas.width, fxCanvas.height); };
    // p: { x, y, vx, vy, g, drag, rot, vr, s, color, shape, life, floor, flip }
    FX.add = list => {
      for (const p of list) {
        p.age = 0; p.rot = p.rot || 0; p.vr = p.vr || 0; p.g = p.g == null ? 900 : p.g; p.drag = p.drag == null ? 0.6 : p.drag;
        p.life = p.life || 2.5; p.flip = p.flip == null ? Math.random() * 10 : p.flip; p.vflip = p.vflip == null ? 6 + Math.random() * 8 : p.vflip;
        FX.parts.push(p);
      }
      if (K.reduce) { FX.freeze(); return; }
      if (!FX.running) { FX.running = true; FX.last = performance.now(); requestAnimationFrame(FX.tick); }
    };
    function stepP(p, dt) {
      p.age += dt;
      if (p.resting) return;
      p.vy += p.g * dt;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k;
      if (p.sway) p.vx += Math.sin(p.age * 3 + p.flip) * p.sway * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += p.vflip * dt;
      if (p.floor != null && p.y >= p.floor) {
        if (p.bounce && Math.abs(p.vy) > 120) { p.y = p.floor; p.vy *= -p.bounce; p.vx *= 0.6; }
        else { p.y = p.floor; p.resting = true; p.vr = 0; }
      }
    }
    FX.tick = now => {
      const dt = Math.min(0.05, (now - FX.last) / 1000); FX.last = now;
      for (const p of FX.parts) stepP(p, dt);
      FX.parts = FX.parts.filter(p => p.age < p.life || p.keep);
      FX.draw();
      if (FX.parts.some(p => !p.resting || (!p.keep && p.age < p.life))) requestAnimationFrame(FX.tick); else FX.running = false;
    };
    // Reduce motion: the burst as one still picture, a moment into its flight.
    FX.freeze = () => {
      for (const p of FX.parts) if (!p.frozen) { const T = p.stillT == null ? 0.45 : p.stillT; for (let t = 0; t < T; t += 1 / 60) stepP(p, 1 / 60); p.frozen = true; p.keep = true; }
      FX.draw();
    };
    FX.draw = () => {
      const c = FX.cx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      c.setTransform(FX.dpr, 0, 0, FX.dpr, 0, 0);
      for (const p of FX.parts) {
        const fade = p.keep || p.resting ? 1 : Math.max(0, Math.min(1, (p.life - p.age) / 0.5));
        if (fade <= 0) continue;
        c.save();
        c.globalAlpha = fade * (p.alpha == null ? 1 : p.alpha);
        c.translate(p.x, p.y); c.rotate(p.rot);
        drawShape(c, p);
        c.restore();
      }
    };
    function drawShape(c, p) {
      const s = p.s;
      c.fillStyle = p.color;
      switch (p.shape) {
        case 'rect': c.scale(1, Math.cos(p.flip)); c.fillRect(-s / 2, -s * 0.3, s, s * 0.6); break;
        case 'circle': c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.fill(); break;
        case 'ring': c.strokeStyle = p.color; c.lineWidth = s * 0.12; c.beginPath(); c.arc(0, 0, s / 2 * (1 + p.age * 4), 0, 7); c.stroke(); break;
        case 'star': {
          c.scale(1, 0.75 + 0.25 * Math.cos(p.flip));
          c.beginPath();
          for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.22 : s / 2; c.lineTo(r * Math.cos(a), r * Math.sin(a)); }
          c.closePath(); c.fill();
          if (p.edge) { c.strokeStyle = p.edge; c.lineWidth = s * 0.08; c.stroke(); }
          break;
        }
        case 'popcorn': {
          const lobes = [[0, 0, 0.32], [-0.26, -0.12, 0.24], [0.25, -0.14, 0.25], [0.02, -0.3, 0.22], [-0.12, 0.2, 0.2], [0.18, 0.18, 0.19]];
          c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(0.03 * s, 0.12 * s, s * 0.16, 0, 7); c.fill();
          c.strokeStyle = 'rgba(120,90,40,0.55)'; c.lineWidth = Math.max(1, s * 0.05);
          for (const [x, y, r] of lobes) { c.beginPath(); c.arc(x * s, y * s, r * s, 0, 7); c.fillStyle = '#fffaf0'; c.fill(); c.stroke(); }
          c.fillStyle = '#f2d27a'; c.beginPath(); c.arc(0.06 * s, 0.05 * s, s * 0.1, 0, 7); c.fill();
          break;
        }
        case 'clod': c.beginPath(); c.ellipse(0, 0, s / 2, s * 0.38, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(s * 0.1, s * 0.08, s * 0.25, s * 0.18, 0, 0, 7); c.fill(); break;
        case 'shard': c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(s * 0.4, s * 0.35); c.lineTo(-s * 0.35, s * 0.3); c.closePath(); c.fill(); break;
        case 'coin': {
          c.scale(Math.max(0.15, Math.abs(Math.cos(p.flip))), 1);
          c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.fill();
          c.strokeStyle = '#a16207'; c.lineWidth = s * 0.1; c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(-s * 0.12, -s * 0.12, s * 0.12, 0, 7); c.fill();
          break;
        }
        case 'gem': c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(s * 0.42, -s * 0.1); c.lineTo(0, s / 2); c.lineTo(-s * 0.42, -s * 0.1); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(s * 0.2, -s * 0.1); c.lineTo(-s * 0.2, -s * 0.1); c.closePath(); c.fill(); break;
        case 'blob': {
          c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.fill();
          c.fillStyle = p.hi || 'rgba(255,240,180,0.7)'; c.beginPath(); c.arc(-s * 0.15, -s * 0.15, s * 0.16, 0, 7); c.fill();
          break;
        }
        case 'drop': c.beginPath(); c.moveTo(0, -s * 0.6); c.quadraticCurveTo(s * 0.45, 0, 0, s * 0.4); c.quadraticCurveTo(-s * 0.45, 0, 0, -s * 0.6); c.fill(); break;
        case 'leaf': c.beginPath(); c.ellipse(0, 0, s / 2, s / 5, 0, 0, 7); c.fill(); break;
        case 'spark': c.strokeStyle = p.color; c.lineWidth = s * 0.18; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s / 2, 0); c.lineTo(s / 2, 0); c.moveTo(0, -s / 2); c.lineTo(0, s / 2); c.stroke(); break;
        default: c.fillRect(-s / 2, -s / 2, s, s);
      }
    }
    // Confetti from a point, upward.
    K.CONFETTI = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6'];
    K.burst = (x, y, n, o = {}) => {
      const sc = o.scale || 1, list = [], colors = o.colors || K.CONFETTI;
      for (let i = 0; i < n; i++) {
        const a = (o.angle == null ? -Math.PI / 2 : o.angle) + (Math.random() - 0.5) * (o.spread == null ? 1.6 : o.spread);
        const sp = (o.speed || 700) * (0.45 + Math.random() * 0.75) * sc;
        list.push(Object.assign({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: (o.g == null ? 900 : o.g) * sc, drag: o.drag == null ? 1.2 : o.drag,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, s: (o.size || 12) * sc * (0.7 + Math.random() * 0.6),
          color: colors[i % colors.length], shape: o.shape || 'rect',
          life: (o.life || 2.6) * (0.8 + Math.random() * 0.4), sway: o.sway == null ? 40 * sc : o.sway, floor: o.floor, bounce: o.bounce,
          stillT: o.stillT
        }, o.extra ? o.extra(i) : null));
      }
      FX.add(list);
    };

    // ---- Sounds, through the shell's own
    function tone(f, d, o = {}) { C.snd.tone({ f, f2: o.to, dur: d, vol: (o.vol || 0.18) * 1.4, type: o.type, at: o.at, attack: 0.01 }); }
    function noise(d, o = {}) { C.snd.noise({ type: o.type, freq: o.f || 1000, freq2: o.to, q: o.q || 1, dur: d, vol: (o.vol || 0.3) * 1.4, attack: o.att || 0.005, at: o.at }); }
    K.tone = tone; K.noise = noise;
    K.sfx = {
      step: () => { tone(620, 0.09, { type: 'triangle', vol: 0.16 }); tone(930, 0.08, { type: 'triangle', vol: 0.08, at: 0.04 }); },
      back: () => tone(420, 0.14, { type: 'triangle', to: 300, vol: 0.12 }),
      pop: () => { noise(0.07, { f: 1900, q: 0.9, vol: 0.55 }); tone(700, 0.05, { to: 180, vol: 0.12 }); },
      chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, { type: 'triangle', vol: 0.14, at: i * 0.09 })),
      fanfare: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 6 ? 0.7 : 0.18, { type: 'square', vol: 0.07, at: i * 0.12 })),
      boom: () => { tone(90, 1.2, { to: 28, vol: 0.5 }); noise(1.4, { type: 'lowpass', f: 600, to: 80, vol: 0.5, att: 0.01 }); },
      whoosh: d => noise(d || 1, { f: 300, to: 2800, q: 0.7, vol: 0.25, att: 0.2 }),
      rumble: d => noise(d || 0.8, { type: 'lowpass', f: 140, vol: 0.35, att: 0.08 }),
      crunch: () => { for (let i = 0; i < 4; i++) noise(0.05, { f: 2400 - i * 300, q: 2, vol: 0.4, at: i * 0.07 }); },
      splat: () => { noise(0.35, { type: 'lowpass', f: 700, to: 120, vol: 0.7 }); tone(160, 0.3, { to: 50, vol: 0.3 }); },
      click: () => { noise(0.03, { f: 3200, q: 3, vol: 0.5 }); tone(1500, 0.04, { type: 'square', vol: 0.05 }); },
      creak: () => tone(110, 0.7, { type: 'sawtooth', to: 190, vol: 0.06 }),
      beep: hi => tone(hi ? 1320 : 880, hi ? 0.5 : 0.16, { type: 'square', vol: 0.08 }),
      boing: () => tone(220, 0.35, { type: 'triangle', to: 660, vol: 0.14 }),
      sparkle: () => [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.25, { vol: 0.06, at: i * 0.05 }))
    };
    // A steady step: shown goes from where it is to `to`, and draw(v) runs each frame.
    K.glide = (c, to, draw, dur, ez) => { const from = K.shown; return c.tween(dur || 420, e => { K.shown = from + (to - from) * e; draw(K.shown); }, ez || E.out); };

    // ---- The mode, for the shell
    K.mode = M => {
      let moving = null;   // the step that plays now
      // (With none of the classes the last picture had on the stage.)
      const build = () => { stage.removeAttribute('class'); M.build(K.w, K.h); };
      function stand() {
        killAll(); moving = null;
        FX.resize(K.w, K.h);
        const bs = Math.round(clamp(Math.min(K.w, K.h) * 0.09, 28, 54));
        win.style.setProperty('--bs', bs + 'px');
        build();
        K.shown = S.count;
        if (S.count >= S.goal) { K.phase = 'done'; M.show(S.goal); M.final(); }
        else { K.phase = 'rest'; M.show(S.count); }
        if (M.onStep) M.onStep();
      }
      return Object.assign(M.rewardBox ? { rewardBox: M.rewardBox } : {}, {
        round() { if (M.round) M.round(); },
        layout(w, h) { K.w = w; K.h = h; stand(); if (S.count >= S.goal) C.showAgain(0); },   // (a new size cuts the ending short)
        render(o) {
          if (o.reason === 'again') {
            killAll(); FX.clear(); moving = null; K.phase = 'rest';
            build(); K.shown = 0; M.show(0);
            if (M.onStep) M.onStep();
            if (M.enter && !K.reduce) { const c = ctx(); run(c, () => M.enter(c)); }
            return;
          }
          if (o.instant || !o.dir) { stand(); return; }
          if (o.dir < 0 && o.from >= S.goal) {   // the ending goes, and the last step is still to take
            killAll(); FX.clear(); moving = null; K.phase = 'rest';
            build(); K.shown = S.count; M.show(S.count);
            if (M.onStep) M.onStep();
            K.sfx.back(); C.busy(100);
            return;
          }
          // (A step cut short is finished first, so nothing is left hanging halfway.)
          if (moving) { moving.kill(); const v = K.shown; M.show(o.from); K.shown = v; }
          const c = moving = ctx(), done = () => { if (moving === c) moving = null; };
          if (M.onStep) M.onStep();
          if (o.dir < 0) { K.sfx.back(); C.busy(500); run(c, () => M.step(o.from, o.to, c, false, true)).then(done); return; }
          if (o.to < S.goal) { K.sfx.step(); C.busy(600); run(c, () => M.step(o.from, o.to, c, false)).then(done); return; }
          K.phase = 'payoff'; C.busy(1000);
          const beat = setInterval(() => { if (c.alive && K.phase === 'payoff') C.busy(400); else clearInterval(beat); }, 200);
          run(c, async () => {
            await M.step(o.from, o.to, c, true);
            if (!K.reduce && M.payoff) await M.payoff(c);
            M.final();
          }).then(ok => { clearInterval(beat); done(); if (ok) { K.phase = 'done'; C.showAgain(200); } });
        },
        theme() { stand(); if (S.count >= S.goal) C.showAgain(0); },
        motion() { stand(); },
        bump(dir) { if (M.bump && K.phase === 'done') M.bump(dir); },
        tap(e) { return !!(M.tapAt && M.tapAt(e)); },
        state() { return Object.assign({ phase: K.phase, shown: K.shown }, M.state ? M.state() : null); }
      });
    };
    return K;
  };
})();
