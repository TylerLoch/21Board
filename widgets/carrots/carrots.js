/*
 * Carrots: the shell every mode is built on. It holds what's saved, takes the steps, draws the window's own two buttons,
 * sets the menu, and loads the one mode that plays.
 *
 * Saved (docs/DATA-FORMAT.md):
 *   content  { runs: { "<mode>": { count, round, seed } }, keep: { "<mode>": { … } } }. A run is how far the class has come
 *            in a mode: the steps so far, how many times it has started over at the goal, and the number its pictures are
 *            drawn from. Each mode has its own, so a run always goes with its mode, whichever of the two arrives first
 *            from another device. Every mode used in this window keeps its run. keep is what a mode keeps between
 *            rounds, such as Egg hatch's shelf.
 *   config   { mode, modes, words, sound, recent }. mode is the one that plays. modes has the settings of every mode used
 *            in this window, by its key: { goal, reward, opts }. reward is what the finish line says: a ready-made one's
 *            key, or 'own' for the teacher's words. words has everything the teacher typed, by mode, so a template can
 *            leave it out: { "<mode>": { reward, … } }. recent is the last 5 modes' keys, newest first.
 * Everything is saved as it's tapped, before it moves. So a reload, a language change, or a close in the middle of an ending
 * comes back to the end of it. Nothing is ever saved because something arrived.
 *
 * What a mode draws comes only from what's saved, so every device draws the same thing. A change from another device, an
 * Undo, or Board history shows at once: one step more or fewer plays as a step, in silence, a new round starts as one, and
 * anything else is drawn as it stands. Another mode, goal, reward, or option starts the page again, clean, as Start does.
 *
 * preview.html runs this same file beside the teacher's list, with a stand-in for Board21 that saves nothing.
 *
 * A mode is a file, modes/<key>.js, with one call:
 *
 *   Carrots.mode({
 *     key: 'long-cat',
 *     css: `…`, html: `…`,          // the mode's own. Its ids and classes are its own business: it's alone in the page.
 *     again: 'eggHatch.newEgg',     // the row of its last button. None: Again.
 *     banner: true,                 // it has no place of its own for the reward: the shell shows it (rewardBox moves it)
 *     canvas: true,                 // it draws on a canvas, so it draws again when the board's Size changes
 *     start(C) { …; return { layout, render, … }; }
 *   });
 *
 * start runs once, with its markup in the page, and returns:
 *   round()        A round begins, or what's saved was replaced: work out its look again, from C.seed(), C.round(), C.opt(),
 *                  C.pick(), and C.kept(). Nothing is drawn yet. Called before the first layout too.
 *   layout(w, h)   Draw everything for S.count, at this size. Called first, at each new size, and when a round was replaced.
 *   render(o)      Show a change. o: { from, to, dir, instant, reason, remote }.
 *                    reason 'step': from → to, dir 1 or -1. To the goal, play the ending, then C.showAgain().
 *                    reason 'again': the ending goes, and the next round comes in. round() has run.
 *                    instant, or dir 0: draw S.count as it stands.
 *   again()        optional. The class starts over at the goal: keep what this round leaves (C.keep). Only where it's tapped.
 *   kept()         optional. What it keeps changed elsewhere, and nothing else did.
 *   bump(dir)      optional. A tap at the goal, or ‹ at 0.
 *   takeBack(look) optional. ‹, before it's a step: take back something of the mode's own that came last, such as the
 *                  teacher's point, and return true. look: only say if there is something, so ‹ and Start over work at 0.
 *   over()         optional. The menu's Start over: whatever this run added to what's kept goes.
 *   tap(e)         optional. A tap in the window, before it's a step. true: it was taken.
 *   theme(dark), motion(less), sound(on), lock(locked)   optional. It changed.
 *   rewardBox(w, h)   optional. Where the shell's banner goes: { x, y, w, h }. It can grow taller than h, and stays above the
 *                    window's buttons.
 *   state()        optional. For tests.
 *
 * The rest of what a mode can use is at the end, in window.Carrots.
 */
(() => {
  'use strict';
  const L = self.CARROTS_LIST, NS = 'http://www.w3.org/2000/svg', RECENT = 5, SEEDS = 2147483646;
  const $ = id => document.getElementById(id), root = document.documentElement;
  const win = $('win'), back = $('back'), again = $('again'), rewardEl = $('crReward'), sayEl = $('crSay'), idle = $('crIdle'), css = $('crCss');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const clone = v => JSON.parse(JSON.stringify(v));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---- Drawing helpers ------------------------------------------------------------------------------------------------
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
      else if (k === 'text') e.textContent = attrs.text;
      else if (k === 'html') e.innerHTML = attrs.html;
      else e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach(c => c != null && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return e;
  }
  function s(tag, attrs, html) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  }
  // A seeded random: the same numbers on every device.
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const ease = {
    out: k => 1 - Math.pow(1 - k, 3),
    inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
    lin: k => k
  };
  function tween(dur, fn, e = ease.out) {
    let raf = 0, stop = false, done;
    const p = new Promise(res => {
      done = res;
      const t0 = performance.now();
      const tick = now => {
        if (stop) return res(false);
        const k = dur <= 0 ? 1 : clamp((now - t0) / dur, 0, 1);   // (a frame's time can be a little before the tween began)
        fn(e(k), k);
        if (k < 1) raf = requestAnimationFrame(tick); else res(true);
      };
      raf = requestAnimationFrame(tick);
    });
    p.cancel = () => { stop = true; cancelAnimationFrame(raf); done(false); };
    return p;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Shrink a box's text until it fits the box. The box needs a width (and a height if hBound).
  function fit(el, max, min = 8, hBound = true) {
    const ok = () => el.scrollWidth <= el.clientWidth + 1 && (!hBound || el.scrollHeight <= el.clientHeight + 1);
    el.style.fontSize = max + 'px';
    if (ok()) return max;
    let lo = min, hi = max;
    for (let i = 0; i < 11; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'px'; if (ok()) lo = mid; else hi = mid; }
    el.style.fontSize = lo + 'px';
    return lo;
  }

  // ---- What's saved, checked as it's read: it can come from a file ------------------------------------------------------
  const goalOf = (m, opts, v) => { const [lo, first, hi] = L.range(m, opts); return Number.isInteger(v) ? clamp(v, lo, hi) : first; };
  // A mode with its settings, or null for one that isn't here.
  function readPlay(c) {
    c = obj(c);
    if (typeof c.mode !== 'string' || !has(L.byKey, c.mode)) return null;
    const m = L.byKey[c.mode], opts = {}, words = {}, was = obj(c.opts), typed = obj(c.words);
    const text = (k, max) => { const v = has(typed, k) && typeof typed[k] === 'string' ? typed[k].slice(0, max).trim() : ''; if (v) words[k] = v; };
    text('reward', m.rewardMax || L.WORDS_MAX);
    for (const o of m.opts) {
      if (o.text) text(o.key, o.text);
      else opts[o.key] = has(was, o.key) && (o.values ? typeof was[o.key] === 'string' && has(o.values, was[o.key]) : typeof was[o.key] === 'boolean') ? was[o.key] : o.def;
    }
    const reward = c.reward === 'own' && words.reward ? 'own' : typeof c.reward === 'string' && has(L.rewardBy, c.reward) ? c.reward : L.REWARDS[0].key;
    return { mode: m.key, goal: goalOf(m, opts, c.goal), reward, opts, words };
  }
  // modes: each one's settings, whole, as readPlay gives them. play is the one that plays.
  function readConfig(c) {
    c = obj(c);
    const modes = {}, sets = obj(c.modes), words = obj(c.words), listed = Array.isArray(c.recent) ? c.recent : [];
    for (const k of Object.keys(sets)) if (has(L.byKey, k)) modes[k] = readPlay({ ...obj(sets[k]), mode: k, words: words[k] });
    // (Before the first release, only the last 5 had settings, whole, in recent, and the one that plays had its own beside mode.)
    if (!c.modes) for (const p of listed.concat(c).map(readPlay)) if (p) modes[p.mode] = p;
    const recent = [...new Set(listed.map(r => (typeof r === 'string' ? r : obj(r).mode)))].filter(k => typeof k === 'string' && has(L.byKey, k)).slice(0, RECENT);
    for (const k of recent.concat(typeof c.mode === 'string' ? c.mode : [])) if (has(L.byKey, k) && !modes[k]) modes[k] = readPlay({ mode: k });
    return { play: (typeof c.mode === 'string' && has(modes, c.mode) && modes[c.mode]) || null, sound: ['on', 'quiet', 'off'].includes(c.sound) ? c.sound : 'on', modes, recent };
  }
  // The other way: what's saved.
  function config(c) {
    const modes = {}, words = {};
    for (const k in c.modes) { const p = c.modes[k]; modes[k] = { goal: p.goal, reward: p.reward, opts: p.opts }; if (Object.keys(p.words).length) words[k] = p.words; }
    return clone({ mode: c.play ? c.play.mode : undefined, modes, words, sound: c.sound, recent: c.recent });
  }
  const int = (v, lo, hi, or) => (Number.isInteger(v) && v >= lo && v <= hi ? v : or);
  const readRun = (r, mode) => ({ count: int(obj(r).count, 0, L.GOAL_MAX, 0), round: int(obj(r).round, 0, 1e6, 0), seed: int(obj(r).seed, 1, SEEDS, nameSeed(mode)) });
  function readData(d) {
    const runs = {}, keep = {};
    for (const [from, to, read] of [[obj(obj(d).runs), runs, readRun], [obj(obj(d).keep), keep, obj]]) for (const k of Object.keys(from)) if (has(L.byKey, k)) to[k] = read(from[k], k);
    return { runs, keep };
  }
  // (A mode with no run saved, such as in a template: every device starts it alike.)
  const nameSeed = mode => { let n = 7; for (const ch of mode) n = Math.imul(n, 31) + ch.charCodeAt(0) | 0; return (n >>> 0) % SEEDS + 1; };
  const newSeed = () => Math.floor(Math.random() * SEEDS) + 1;
  function mix(a, b) {
    let n = (a ^ Math.imul(b + 1, 0x9E3779B1)) >>> 0;
    n = Math.imul(n ^ n >>> 16, 0x45d9f3b); n = Math.imul(n ^ n >>> 16, 0x45d9f3b);
    return ((n ^ n >>> 16) >>> 0) % SEEDS + 1;
  }

  // ---- State ------------------------------------------------------------------------------------------------------------
  let cfg = readConfig(null), data = readData(null), run = readRun(null, '');
  let def = null, M = null;        // the mode's file, and what its start() returned
  let up = false;                  // it's drawn: the window had a size
  let asked = false, leaving = false, locked = false, open = false;   // it's loading or here; the page is starting again; a screen for the teacher is open
  let gen = 0, busyUntil = 0, againT = 0, lateT = 0, W = 0, H = 0, sig = '', zoom = 1;
  let silent = true;               // only a tap here makes a sound here (with two live devices: Board21.live.quiet)
  let holding = false, keepT = 0;  // (two saves as one, and a save that waits for the typing to stop)
  const S = {
    count: 0, goal: 10, rm: false, lang: L_lang(),
    get sound() { return cfg.sound !== 'off' && (Board21.live.on ? !Board21.live.quiet(!silent) : !silent); }
  };
  function L_lang() { const l = Board21.language; return Board21.languages.includes(l) ? l : 'en'; }
  const t = (key, vars) => Board21.t(key, vars), ui = (key, vars) => Board21.ui(key, vars);
  const num = n => Board21.format.number(n);
  const play = () => cfg.play;
  const calm = p => p.catch(() => {});   // (the board keeps it, says so, and tries again by itself)

  function save() {
    clearTimeout(keepT); keepT = 0;
    if (holding || !cfg.play) return;
    data.runs[cfg.play.mode] = { count: S.count, round: run.round, seed: run.seed };
    run = data.runs[cfg.play.mode];
    calm(Board21.save(clone(data)));
  }

  // ---- Sound: made here, nothing loaded ---------------------------------------------------------------------------------
  const Snd = {
    ctx: null, out: null, noiseBuf: null,
    level: () => ({ on: .7, quiet: .22 }[cfg.sound] || 0),
    // loop: music a tap here started. It plays on while another device takes steps.
    ac(loop) {
      if (loop ? cfg.sound === 'off' || !this.ctx : !S.sound) return null;
      try {
        if (!this.ctx) {
          const C = window.AudioContext || window.webkitAudioContext;
          if (!C) return null;
          this.ctx = new C();
          this.out = this.ctx.createGain(); this.out.gain.value = this.level();
          const comp = this.ctx.createDynamicsCompressor();
          this.out.connect(comp); comp.connect(this.ctx.destination);
        }
        // (Not tapped here, and the browser waits for one: nothing now, or it would all play at that tap.)
        if (this.ctx.state === 'suspended') { this.ctx.resume().catch(() => {}); if (silent) return null; }
        return this.ctx;
      } catch (e) { return null; }
    },
    // Sound turned on, quiet, or off: at once, for what's playing too.
    set() { if (this.ctx) this.out.gain.setTargetAtTime(this.level(), this.ctx.currentTime, .015); },
    tone(o) {
      const c = this.ac(o.loop); if (!c) return null;
      const t0 = c.currentTime + (o.at || 0), d = o.dur ?? 0.3, v = o.vol ?? 0.12, a = o.attack ?? 0.006;
      const g = c.createGain(), osc = c.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t0);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.glide ?? d));
      if (o.detune) osc.detune.value = o.detune;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      let node = osc;
      if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
      node.connect(g); g.connect(o.dest || this.out);
      osc.start(t0); osc.stop(t0 + d + 0.05);
      return { osc, g };
    },
    noise(o) {
      const c = this.ac(o.loop); if (!c) return null;
      if (!this.noiseBuf) {
        const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = b;
      }
      const t0 = c.currentTime + (o.at || 0), d = o.dur ?? 0.2, v = o.vol ?? 0.06;
      const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1200; f.Q.value = o.q ?? 1;
      if (o.freq2) f.frequency.exponentialRampToValueAtTime(o.freq2, t0 + d);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack ?? 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      src.connect(f); f.connect(g); g.connect(o.dest || this.out);
      src.start(t0, Math.random()); src.stop(t0 + d + 0.05);
      return { src, g, f };
    },
    // A soft bell: a few partials that ring down.
    bell(f, o = {}) {
      const at = o.at || 0, vol = o.vol ?? 0.1, dur = o.dur ?? 1.4;
      [[1, 1], [2.0, .32], [3.01, .14], [4.2, .06]].forEach(([m, k]) => this.tone({ f: f * m, at, dur: dur / Math.sqrt(m), vol: vol * k, attack: 0.003 }));
    }
  };

  // ---- The reward ---------------------------------------------------------------------------------------------------------
  const rewardText = () => { const p = cfg.play; return !p ? '' : p.reward === 'own' ? p.words.reward : t(L.rewardBy[p.reward].label); };
  // The shell's own banner for it: for a mode with no place of its own (banner: true), or one whose place is too small for
  // this reward in this window (Carrots.banner). It shows with the last button, and grows taller for a long one.
  let tight = false;
  function placeReward() {
    const on = !!def && (def.banner || tight) && atGoal() && !again.hidden, was = !rewardEl.hidden;
    rewardEl.hidden = !on;
    if (!on) return;
    if (!was) { rewardEl.replaceChildren(h('span', { text: rewardText() })); rewardEl.classList.remove('show'); }
    const gap = parseFloat(win.style.getPropertyValue('--btn-gap')) || 8, top = Math.max(gap, topCorner()), span = rewardEl.firstChild;
    span.style.overflowWrap = '';
    const at = (M.rewardBox && M.rewardBox(W, H)) || { x: W * .05, y: top, w: W * .9, h: 0 }, floor = H - gap * 2 - (parseFloat(win.style.getPropertyValue('--btn')) || 40);
    for (const part of [.17, .27, .4]) {
      const bh = part === .17 && at.h || Math.max(at.h, clamp(H * part, 28, 190));
      Object.assign(rewardEl.style, { left: at.x + 'px', top: Math.max(gap, Math.min(at.y, floor - bh)) + 'px', width: at.w + 'px', height: bh + 'px' });
      const size = fit(rewardEl, Math.min(bh * .6, W * .1, 96), 10);
      if (size > 10.2 && size >= Math.min(15, bh * .4)) break;   // (at 10 it may not fit at all)
    }
    // (One long word can be wider than the window. Only then does it break.)
    if (rewardEl.scrollWidth > rewardEl.clientWidth + 1) span.style.overflowWrap = 'anywhere';
    if (!was) { void rewardEl.offsetWidth; rewardEl.classList.add('show'); }
  }

  // ---- The window's own buttons ---------------------------------------------------------------------------------------------
  const begun = () => S.count > 0 || !!(M && M.takeBack && M.takeBack(true));
  function syncButtons() {
    back.hidden = !up; back.disabled = !begun();
    if (S.count < S.goal) { clearTimeout(againT); clearTimeout(lateT); again.hidden = true; again.classList.remove('show'); placeReward(); }
  }
  // The mode's last button, once its ending is over, with the reward's banner if it's the shell's.
  function showAgain(delay = 0) {
    clearTimeout(againT);
    const g = gen;
    againT = setTimeout(() => {
      if (g !== gen || S.count !== S.goal) return;
      clearTimeout(lateT);
      if (again.hidden) { again.hidden = false; again.classList.remove('show'); void again.offsetWidth; again.classList.add('show'); }   // (asked again, it stays put)
      placeReward();
    }, S.rm ? 0 : delay);
  }
  const atGoal = () => S.count === S.goal;
  const settle = () => { if (atGoal()) showAgain(0); };
  function measure() {
    underTab();
    W = win.clientWidth; H = win.clientHeight;
    const m = Math.min(W, H), info = (Board21.context && Board21.context.window) || {}, c = info.corners || {}, px = v => clamp(Number(v) || 0, 0, 2000);
    win.style.setProperty('--btn', clamp(Math.round(m * 0.115), 30, 64) + 'px');
    win.style.setProperty('--btn-gap', clamp(Math.round(m * 0.025), 5, 16) + 'px');
    // The board's own buttons and clock over the bottom corners: this window's two go above them.
    win.style.setProperty('--cr-l', (px(c.left) ? px(c.height) + 6 : 0) + 'px');
    win.style.setProperty('--cr-r', (px(c.right) ? px(c.height) + 6 : 0) + 'px');
    win.style.setProperty('--cr-t', topCorner() + 'px');
    zoom = Number(info.zoom) || 1;
  }
  // In an app of its own, the small tab with its name can sit over the top edge. Everything starts below it.
  const underTab = () => root.style.setProperty('--cr-tab', clamp(Number(((Board21.context && Board21.context.window) || {}).tab) || 0, 0, 200) + 'px');
  function topCorner() { const c = ((Board21.context && Board21.context.window) || {}).corners, top = c && c.top; return top && (Number(top.left) || Number(top.right)) ? clamp(Number(top.height) || 0, 0, 2000) + 4 : 0; }
  // Draw the mode at the window's size. A window with no size yet waits for one.
  function layout() {
    if (!M || open) return;
    measure();
    if (!W || !H) return;
    sig = look();
    const first = !up;
    up = true;
    M.layout(W, H);
    if (first) { syncButtons(); settle(); }
    placeReward();
  }

  // ---- Steps ------------------------------------------------------------------------------------------------------------------
  const live = () => !!M && up && !open && !leaving;
  function say() { sayEl.textContent = t('of', { n: num(S.count), goal: num(S.goal) }) + (atGoal() ? '. ' + rewardText() : ''); }
  // Whatever an ending or a step left moving stops, and what it moved goes back to where the mode draws it. (An animation
  // that was waited for says so with an AbortError, which is no news.)
  function still() { win.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); }); }
  addEventListener('unhandledrejection', e => { if (e.reason && e.reason.name === 'AbortError') e.preventDefault(); });
  function show(from, to, o) {
    S.count = to; gen++;
    syncButtons();
    if (o.instant || o.reason === 'again' || from === S.goal) still();
    M.render(Object.assign({ from, to, dir: 0, instant: false, remote: false }, o));
    // (An ending that never got to its button, such as one a hidden tab held up, gets it anyway.)
    if (to === S.goal && o.reason === 'step') { const g = gen; clearTimeout(lateT); lateT = setTimeout(() => { if (g === gen && again.hidden) showAgain(0); }, 20000); }
    say(); setMenu();
  }
  // One step on (1) or back (-1), or several at once: a tap, a key, or a mode's own button.
  function step(n) {
    if (!live()) return;
    silent = false;
    if (n < 0 && M.takeBack && M.takeBack(false)) return;
    const from = S.count, to = clamp(from + n, 0, S.goal), dir = n < 0 ? -1 : 1;
    if (to === from) { if (M.bump) M.bump(dir); Board21.live.send({ bump: dir }); return; }
    show(from, to, { dir, reason: 'step' });
    save();
  }
  // Any count, drawn as it stands: a total the teacher types.
  function setCount(n) {
    if (!live()) return;
    n = clamp(Math.round(Number(n) || 0), 0, S.goal);
    if (n === S.count) return;
    const from = S.count;
    show(from, n, { instant: true, reason: 'set' }); settle();
    save();
  }
  // At the goal, the mode's last button: the next round.
  function startAgain() {
    if (!live() || !atGoal()) return;
    silent = false;
    const from = S.count;
    holding = true;
    if (M.again) M.again();
    run.round++;
    holding = false;
    S.count = 0;
    if (M.round) M.round();
    show(from, 0, { reason: 'again' });
    save();
    win.focus({ preventScroll: true });
  }
  // The menu's Start over: back to 0. At the goal it's a new round, but a mode keeps nothing of the last.
  function startOver() {
    if (!live() || locked || !begun()) return;
    holding = true;
    if (M.over) M.over();
    holding = false;
    if (atGoal()) run.round++;
    replaced(0);
    save();
  }
  // What's saved was replaced: the round is worked out again, and drawn as it stands.
  function replaced(count) {
    S.count = count; gen++;
    if (M.round) M.round();
    syncButtons(); still();
    M.layout(W, H);
    M.render({ from: count, to: count, dir: 0, instant: true, reason: 'set', remote: silent });   // (and whatever still plays stops)
    settle(); placeReward();
    say(); setMenu();
  }

  // ---- From another tab, another device, an Undo, or Board history ---------------------------------------------------------------
  Board21.on('data', d => {
    const mode = cfg.play && cfg.play.mode, mine = keepT && mode ? data.keep[mode] : null, wasKept = JSON.stringify(mode ? data.keep[mode] || null : null);
    data = readData(d);
    if (mine) data.keep[mode] = mine;   // (typed here a moment ago, and about to be saved)
    if (!mode) return;
    const next = has(data.runs, mode) ? data.runs[mode] : readRun(null, mode), was = run;
    run = next;
    const count = Math.min(next.count, S.goal), kept = JSON.stringify(data.keep[mode] || null) !== wasKept;
    if (!M || !up || open) { S.count = count; if (M && !open && M.round) M.round(); return; }   // (drawn when it can be: layout, closeScreen)
    const round = next.seed !== was.seed || next.round !== was.round, from = S.count;
    if (!round && !kept && count === from) return;
    silent = true;
    if (round && next.seed === was.seed && next.round === was.round + 1 && count === 0 && atGoal()) {
      if (M.round) M.round();
      show(from, 0, { reason: 'again', remote: true });
    } else if (round || (kept && !M.kept)) replaced(count);
    else {
      if (kept) { M.kept(); syncButtons(); setMenu(); }
      if (Math.abs(count - from) === 1) show(from, count, { dir: count - from, reason: 'step', remote: true });
      // (Live, quick taps can come as one: the goal still gets its ending.)
      else if (Board21.live.on && count === S.goal && count > from) { show(from, count - 1, { instant: true, reason: 'set', remote: true }); settle(); show(count - 1, count, { dir: 1, reason: 'step', remote: true }); }
      else if (count !== from) { show(from, count, { instant: true, reason: 'set', remote: true }); settle(); }
    }
  });
  // A tap past the goal, or back from 0, on the other live device: the mode's own answer to it, here too.
  Board21.on('twin', m => {
    if (!m || (m.bump !== 1 && m.bump !== -1) || !live() || open || !M.bump || S.count !== (m.bump > 0 ? S.goal : 0)) return;
    silent = true; M.bump(m.bump);
  });
  Board21.on('config', c => {
    const was = cfg;
    cfg = readConfig(c);
    if (cfg.sound !== was.sound) applySound();
    setMenu();
    if (open && auto && cfg.play) { closeScreen(); return; }
    if (open) return;   // (the teacher is choosing here: closing the screen looks again)
    if (!same(cfg.play, was.play)) restart();
  });
  // The page starts again, clean: nothing of the mode before is left, not a timer, a listener, or a rule of its CSS. The
  // board has to have heard the last save first, since a page on its way out can take its messages with it. It answers
  // getInfo in turn, after them.
  function restart() {
    if (leaving) return;
    if (keepT) save();
    leaving = true;
    const go = () => location.reload();
    Promise.race([Board21.window.getInfo(), sleep(2000)]).then(go, go);
  }

  // ---- The mode's file ----------------------------------------------------------------------------------------------------------
  const load = file => new Promise((res, rej) => { const e = h('script', { src: file }); e.onload = res; e.onerror = () => rej(new Error('Carrots could not load ' + file)); document.head.appendChild(e); });
  async function start() {
    asked = true;
    const p = playing = cfg.play, m = L.byKey[p.mode];
    idle.hidden = true;
    Board21.window.setTitle(ui(m.name));
    if (m.kit) await load('kit.js');
    await load('modes/' + m.key + '.js');
    if (leaving) return;
    css.textContent = def.css;
    win.insertAdjacentHTML('afterbegin', def.html);   // (this widget's own file, never anything saved)
    run = has(data.runs, p.mode) ? data.runs[p.mode] : readRun(null, p.mode);
    S.goal = p.goal; S.count = Math.min(run.count, S.goal);
    win.classList.add('play');
    win.setAttribute('tabindex', '0'); win.setAttribute('role', 'group'); win.setAttribute('aria-label', t('step'));
    again.textContent = t(def.again || 'again');
    M = def.start(C);
    if (M.round) M.round();
    layout();
    setMenu();
  }

  // ---- Settings the board has ------------------------------------------------------------------------------------------------------
  const isDark = () => Board21.theme === 'dark';
  function applyTheme() { root.setAttribute('data-dark', isDark() ? '1' : '0'); }
  function applyMotion() { S.rm = !!Board21.lessMotion; document.body.classList.toggle('rm', S.rm); root.setAttribute('data-motion', S.rm ? 'reduce' : 'full'); }
  function applySound() { Snd.set(); if (M && M.sound) M.sound(S.sound); }
  Board21.on('theme', () => { applyTheme(); if (M && up && M.theme) M.theme(isDark()); });
  Board21.on('motion', () => { applyMotion(); if (M && up) { still(); if (M.motion) M.motion(S.rm); if (atGoal() && again.hidden) showAgain(0); } });
  Board21.on('lock', on => { locked = !!on; if (locked && open) closeScreen(); setIdle(); setMenu(); if (M && M.lock) M.lock(locked); });

  // Draw again when the window's size changes, or the room its corners have. The board also says so when the window is
  // selected and when its font arrives.
  let raf = 0, zoomT = 0;
  const look = () => [win.clientWidth, win.clientHeight, JSON.stringify(((Board21.context && Board21.context.window) || {}).corners || null), document.fonts ? document.fonts.status + document.fonts.size : ''].join();
  function resized() {
    underTab();
    const info = (Board21.context && Board21.context.window) || {};
    if (def && def.canvas && Number(info.zoom) && Math.abs(info.zoom - zoom) > .05) { clearTimeout(zoomT); zoomT = setTimeout(layout, 250); }
    if (look() === sig) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(layout);
  }
  addEventListener('resize', resized);
  Board21.on('resize', resized);
  if (document.fonts) document.fonts.ready.then(resized);

  // ---- The screens for the teacher: screens.js draws them, and hands back a mode with its settings ------------------------------------
  const Screens = () => self.CARROTS_SCREENS;
  // auto: it opened by itself, in a new window. Until someone touches it, it's no edit, and it makes way for a mode started
  // in another tab or on another device.
  let auto = false;
  function openScreen(which, byItself) {
    if (locked || leaving) return;
    if (!open) {
      open = true; silent = true; Snd.out && Snd.out.gain.setTargetAtTime(0, Snd.ctx.currentTime, .02);
      document.body.classList.add('cr-screen');
      idle.hidden = true;
    }
    auto = !!byItself;
    editing(!auto);
    $('crScreen').hidden = false;
    Screens().open(which);
  }
  // A window smaller than a screen needs grows to this while it's open. An app's window is the teacher's own, and a bigger
  // least size would only shrink what it shows, so there the screens fit the window (S, M, or L).
  const room = (w, h) => (inApp() ? Board21.window.setMinSize(300, 240) : Board21.window.setMinSize(w, h));
  const inApp = () => !!Board21.context && Board21.context.host === 'app';
  // An edit: with Live sync, the other device keeps showing the window as it was until this is done.
  const editing = on => { if (Board21.editing) Board21.editing(on); };
  for (const type of ['pointerdown', 'keydown']) $('crScreen').addEventListener(type, () => { if (auto) { auto = false; editing(true); } }, true);
  function closeScreen() {
    if (!open) return;
    open = false;
    Screens().close();
    $('crScreen').hidden = true;
    document.body.classList.remove('cr-screen');
    Board21.window.setMinSize(null, null);
    editing(false);
    if (Snd.out) Snd.set();
    setIdle();
    if (!cfg.play) return;
    // (While it was open: another device may have started something else, taken steps, or changed the window's size.)
    if (!asked) start().catch(fail); else if (!M || !same(cfg.play, playing)) restart(); else { const n = Math.min(run.count, S.goal); measure(); if (W && H) { up = true; replaced(n); } win.focus({ preventScroll: true }); }
  }
  let playing = null;   // the settings the mode on the page was started with
  function setIdle() { idle.hidden = !!cfg.play || open; $('crChoose').hidden = locked; }
  $('crChoose').addEventListener('click', () => openScreen('pick'));
  // Start, or a mode from Recent. how: 'new' from 0, 'going' carries on from where the class is, as after Change settings…,
  // 'back' takes up a mode from Recent where it was left, and 'pick' is a mode just chosen: it carries on too, unless it's
  // finished. empty: the mode forgets what it kept, such as its shelf.
  function begin(p, how, empty) {
    p = readPlay(p);
    if (!p || locked) return;
    const old = cfg.modes[p.mode], had = has(data.runs, p.mode) ? data.runs[p.mode] : null;
    if (how === 'pick') how = had && had.count && old && had.count < old.goal ? 'going' : 'new';
    let r = { count: 0, round: 0, seed: newSeed() };
    if (how !== 'new' && had) {
      // A finish stays, with Again there to go on. Before one, a goal now out of reach of the steps is one step away.
      const goal = how === 'going' && old ? old.goal : p.goal, done = had.count >= goal;
      r = { count: Math.min(had.count, done ? p.goal : p.goal - 1), round: had.round, seed: had.seed };
      // A newly picked creature or picture comes now, not after a surprise. (From Recent, nothing was picked.)
      if (how === 'going' && old && L.byKey[p.mode].opts.some(o => o.pick && p.opts[o.key] !== old.opts[o.key] && p.opts[o.key] !== 'surprise')) Object.assign(r, { round: 0, seed: newSeed() }, done ? { count: 0 } : {});
    }
    const recent = [p.mode].concat(cfg.recent.filter(k => k !== p.mode)).slice(0, RECENT);
    cfg = { play: p, sound: cfg.sound, modes: { ...cfg.modes, [p.mode]: p }, recent };
    clearTimeout(keepT); keepT = 0;
    if (empty) { delete data.keep[p.mode]; if (L.byKey[p.mode].keepsRun) r = { count: 0, round: 0, seed: newSeed() }; }
    data.runs[p.mode] = r;
    // (The run goes first, so another device that hears of the mode has it.)
    calm(Board21.save(clone(data)));
    calm(Board21.saveConfig(config(cfg)));
    if (open) { Board21.window.setMinSize(null, null); editing(false); }
    if (asked) { restart(); return; }
    open = false; Screens().close(); $('crScreen').hidden = true; document.body.classList.remove('cr-screen');
    start().catch(fail);
  }
  // (Its file didn't load, such as in a tab open since before this release: the teacher can pick again.)
  function fail(e) { console.error(e); asked = true; M = null; win.classList.remove('play'); Board21.window.setTitle(''); if (locked) return; openScreen('pick'); }

  // ---- The menu -------------------------------------------------------------------------------------------------------------------------
  const icon = d => '<svg viewBox="0 0 24 24">' + d + '</svg>';
  const ICONS = {
    choose: icon('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
    settings: icon('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    startOver: icon('<path d="M4 5v5h5"/><path d="M4.5 10a8 8 0 1 1-.5 4"/>'),
    sound: icon('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.8 7.8 0 0 1 0 11"/>')
  };
  let menuWas = '';
  function setMenu() {
    const p = cfg.play, rows = [
      { id: 'choose', label: ui('menu.choose'), icon: ICONS.choose, disabled: locked }, { separator: true },
      { id: 'settings', label: ui('menu.settings'), icon: ICONS.settings, disabled: locked || !p },
      { id: 'startOver', label: ui('menu.startOver'), icon: ICONS.startOver, disabled: locked || !p || !begun() },
      { id: 'sound', label: ui('menu.sound'), icon: ICONS.sound, value: ui('sound.' + cfg.sound), sub: ['on', 'quiet', 'off'].map(v => ({ id: 'sound:' + v, label: ui('sound.' + v), checked: cfg.sound === v })) }
    ];
    if (cfg.recent.length) rows.push({ separator: true }, { heading: true, label: ui('menu.recent') },
      ...cfg.recent.map(k => ({ id: 'recent:' + k, label: ui(L.byKey[k].name), checked: !!p && k === p.mode, disabled: locked, keepOpen: false })));
    const k = JSON.stringify(rows);
    if (k !== menuWas) { menuWas = k; Board21.menu.set(rows); }
  }
  Board21.on('menu', id => {
    id = String(id);
    if (id === 'choose') openScreen('pick');
    else if (id === 'settings') { if (cfg.play) openScreen('settings'); }
    else if (id === 'startOver') startOver();
    else if (/^sound:(on|quiet|off)$/.test(id)) {
      cfg.sound = id.slice(6);
      if (navigator.userActivation && navigator.userActivation.hasBeenActive) silent = false;
      applySound(); setMenu();
      calm(Board21.saveConfig(config(cfg)));
    } else if (id.startsWith('recent:')) {
      const k = cfg.recent.find(k => 'recent:' + k === id);
      if (!k || locked) return;
      if (cfg.play && k === cfg.play.mode) { closeScreen(); return; }
      begin(cfg.modes[k], 'back');
    }
  });

  // ---- Taps and keys ------------------------------------------------------------------------------------------------------------------------
  back.addEventListener('click', e => { e.stopPropagation(); step(-1); if (e.detail > 0) win.focus({ preventScroll: true }); });   // (so a clicker's next key goes on, not back)
  again.addEventListener('click', e => { e.stopPropagation(); startAgain(); });
  win.addEventListener('click', () => { if (live()) silent = false; }, true);   // (a mode's own button is a tap here too)
  win.addEventListener('click', e => {
    if (!live() || e.target.closest('.nostep, button, input, select, textarea, a, label')) return;
    if (M.tap && M.tap(e)) return;
    step(1);
  });
  document.addEventListener('keydown', e => {
    if (!live() || e.altKey || e.ctrlKey || e.metaKey || (e.target !== win && e.target !== document.body)) return;
    if ([' ', 'Enter', 'ArrowRight', 'ArrowUp', 'PageDown'].includes(e.key)) { e.preventDefault(); if (!e.repeat) step(1); }
    else if (['ArrowLeft', 'ArrowDown', 'Backspace', 'PageUp'].includes(e.key)) { e.preventDefault(); if (!e.repeat) step(-1); }
  });
  Board21.on('beforeclose', () => { if (keepT) save(); });
  addEventListener('pagehide', () => { leaving = true; });
  addEventListener('pageshow', e => { if (e.persisted) leaving = false; });   // (Back brought the page as it was)

  // ---- What a mode can use ----------------------------------------------------------------------------------------------------------------------
  const C = window.Carrots = {
    S, t, h, s, rng, ease, tween, sleep, fit, clamp, snd: Snd, num,
    dark: isDark, rm: () => S.rm,
    // An animation checks it's still the latest: const g = C.gen(); … if (g !== C.gen()) return;
    gen: () => gen,
    busy(ms) { busyUntil = Math.max(busyUntil, performance.now() + (S.rm ? Math.min(ms, 120) : ms)); },
    isBusy: () => performance.now() < busyUntil,
    soundOn: () => cfg.sound !== 'off',   // the Sound menu. S.sound is also false while another device takes steps
    showAgain, step, setCount,
    // The mode's own place for the reward is too small for it: the shell's banner shows it, once the ending is over.
    banner(on) { tight = !!on; },
    // The width the window's last button takes, even while it is hidden.
    againWidth() {
      if (!again.hidden) return again.offsetWidth;
      again.style.visibility = 'hidden'; again.hidden = false;
      const w = again.offsetWidth;
      again.hidden = true; again.style.visibility = '';
      return w;
    },
    redraw() { if (!M || !up) return; gen++; M.render({ from: S.count, to: S.count, dir: 0, instant: true, reason: 'redraw', remote: false }); settle(); },
    // The number this round's pictures come from, the same on every device. salt: another number, for another picture.
    seed: (salt = 0) => mix(mix(run.seed, run.round), salt),
    round: () => run.round,
    opt: key => (cfg.play ? cfg.play.opts[key] : undefined),
    word: key => (cfg.play && cfg.play.words[key]) || '',   // the teacher's own words for one of the mode's options, or ''
    locked: () => locked,
    // Which of all this round shows. The one the teacher picked comes first, and the rest are a surprise: none comes again
    // until each has been. used: those the class has already, so another one comes while there is one.
    pick(key, all, used) {
      const v = C.opt(key), picked = all.includes(v);
      if (picked && run.round === 0) return v;
      if (used) { const left = all.filter(k => !used.includes(k)), from = left.length ? left : all; return from[Math.floor(rng(C.seed(77))() * from.length)]; }
      const bag = all.slice(), r = rng(mix(run.seed, 5));
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (picked) { bag.splice(bag.indexOf(v), 1); bag.unshift(v); }
      return bag[run.round % bag.length];
    },
    // The reward's words, its key ('own' for the teacher's own words), and its words only if it's something to look forward
    // to: what a mode shows before the goal. '' for a cheer, such as You did it!
    reward: rewardText,
    rewardKey: () => (cfg.play ? cfg.play.reward : ''),
    prize: () => (cfg.play && (cfg.play.reward === 'own' || L.rewardBy[cfg.play.reward].prize) ? rewardText() : ''),
    // What the mode keeps between rounds: an object it checks as it reads it. soon: save once the typing stops.
    kept: () => clone((cfg.play && data.keep[cfg.play.mode]) || {}),
    keep(v, soon) {
      if (!cfg.play) return;
      data.keep[cfg.play.mode] = clone(v);
      clearTimeout(keepT); keepT = 0;
      if (soon) keepT = setTimeout(save, 600); else save();
      if (up && !holding) { syncButtons(); setMenu(); }
    },
    // Where ‹ goes: 'right' trades places with the last button, 'top' is the top right corner, and nothing is its own place.
    swap(to) { win.classList.toggle('cr-swap', to === 'right'); win.classList.toggle('cr-top', to === 'top'); },
    dpr: () => Math.min(3, (window.devicePixelRatio || 1) * zoom),
    mode(d) { def = d; }
  };
  // For screens.js.
  C.host = { play, recent: () => cfg.recent, last: mode => cfg.modes[mode] || null, begin, close: closeScreen, read: readPlay, keeps: mode => has(data.keep, mode), needed: () => !cfg.play, room,
    // What preview.html plays: this one's settings, with no sound, and the steps so far.
    sample: (p, count) => ({ config: config({ play: p, modes: { [p.mode]: p }, sound: 'off', recent: [] }), data: { runs: { [p.mode]: { count, round: 0, seed: nameSeed(p.mode) } }, keep: {} } }) };
  // For tests only, as Chance's window.__chance.
  window.__carrots = {
    step: () => step(1), back: () => step(-1), again: startAgain, busy: C.isBusy, mode: () => M, screen: () => open,
    state: () => ({ up, mode: cfg.play && cfg.play.mode, count: S.count, goal: S.goal, rm: S.rm, lang: S.lang, silent, sound: cfg.sound, reward: rewardText(), again: !again.hidden, run: clone(run), extra: M && M.state ? M.state() : null })
  };

  // (Once screens.js is here too: the board can answer before it.)
  const parsed = new Promise(res => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res(); });
  Promise.all([Board21.ready(), parsed]).then(([ctx]) => {
    cfg = readConfig(ctx.config); data = readData(ctx.data); locked = !!ctx.locked;
    applyTheme(); applyMotion(); setMenu(); setIdle(); measure();
    if (cfg.play) { start().catch(fail); return; }
    // A window opened here is selected, on a board someone has touched: the teacher is at this screen, and chooses. One that
    // came from another device, or that the board opened with, waits, so the class never watches the choosing.
    let touched = true;
    try { const a = window.parent !== window && window.parent.navigator.userActivation; if (a) touched = a.hasBeenActive; } catch (e) { /* another site's page */ }
    // (An app is this one window, open because the teacher opened it.)
    if (inApp() || (touched && ctx.window && ctx.window.focused !== false)) openScreen('pick', true);
  });
})();
