/*
 * Carrots: the two screens for the teacher, choose a mode and then its settings. Only this file knows how they look. They
 * live in a shadow root, so a mode's CSS never reaches them, nor theirs a mode.
 *
 * The shell (carrots.js) opens them and closes them:
 *   open('pick')       every mode, by category.
 *   open('settings')   the settings of the mode that plays.
 *   close()            the screen goes.
 * They ask the shell, window.Carrots.host, for what plays (play), the last settings of a mode (recent), and settings
 * checked and filled in (read). Nothing is saved while they're open. They hand back { mode, goal, reward, opts, words } once, with
 * begin(settings, how, empty): 'new' starts the mode from 0, and 'going' changes the one that plays and keeps its steps.
 * empty: the mode forgets what it kept, such as its shelf.
 */
(() => {
  'use strict';
  const L = self.CARROTS_LIST, C = window.Carrots, { h, t, clamp, num } = C, host = C.host;
  const box = document.getElementById('crScreen'), shadow = box.attachShadow({ mode: 'open' });
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const BACK = svg('<path d="M15 5l-7 7 7 7"/>'), CLOSE = svg('<path d="M6 6l12 12M18 6L6 18"/>');
  shadow.appendChild(h('style', { text: `
    :host { all: initial; position: absolute; inset: 0; }
    * { box-sizing: border-box; }
    .screen {
      position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--b21-bg); color: var(--b21-text);
      font-family: var(--b21-font); font-size: clamp(14px, 2.7vmin, 25px); line-height: 1.25; -webkit-tap-highlight-color: transparent;
      user-select: none; -webkit-user-select: none; touch-action: manipulation;
    }
    button, input, select { font: inherit; color: inherit; margin: 0; }
    button { cursor: pointer; }
    :focus-visible { outline: 3px solid var(--b21-accent); outline-offset: 2px; }
    svg { width: 1.5em; height: 1.5em; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; display: block; }
    header { flex: none; display: flex; align-items: center; gap: .5em; min-height: 3.2em; padding: .3em .7em; border-bottom: 1px solid var(--b21-border); }
    h1 { flex: 1; min-width: 0; margin: 0; font-size: 1.2em; font-weight: 700; line-height: 1.15; outline: none !important; }
    .round { flex: none; width: 44px; min-width: 2.4em; height: 44px; min-height: 2.4em; padding: 0; display: grid; place-items: center; border: 0; border-radius: 50%; background: transparent; color: var(--b21-muted); }
    .round:hover { background: var(--b21-surface-2); }
    .body { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: .8em 1em 1.2em; }
    h2 { margin: 1.1em 0 .5em; font-size: 1em; font-weight: 700; color: var(--b21-muted); }
    h2:first-child { margin-top: 0; }

    /* Choose a mode */
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(8.5em, 44%), 1fr)); gap: .8em; }
    .tile { min-width: 0; padding: .35em; display: flex; flex-direction: column; gap: .35em; text-align: center; border: 2px solid var(--b21-border); border-radius: .8em; background: var(--b21-surface); }
    .tile:hover { border-color: var(--b21-accent); }
    .tile[aria-current="true"] { border-color: var(--b21-accent); background: var(--b21-accent-soft); }
    .tile img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: .5em; background: var(--b21-surface-2); pointer-events: none; }
    .tile span { flex: 1; display: grid; place-items: center; min-height: 2.4em; font-weight: 650; line-height: 1.15; hyphens: auto; }

    /* Settings */
    .set { display: grid; gap: 1.1em; max-width: 46em; margin: 0 auto; }
    .top { display: flex; align-items: center; gap: 1em; flex-wrap: wrap; }
    .top img { width: 9em; max-width: 40%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: .6em; background: var(--b21-surface-2); }
    .field { min-width: 0; }
    .label { display: block; margin-bottom: .4em; font-weight: 700; }
    .hint { display: block; margin-top: .15em; font-weight: 400; font-size: .88em; color: var(--b21-muted); }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 1em; }
    .row .label { margin: 0; }
    .stepper { display: inline-flex; align-items: center; gap: .4em; }
    .stepper button { width: 44px; min-width: 2.5em; height: 44px; min-height: 2.5em; padding: 0; border: 1px solid var(--b21-border); border-radius: .6em; background: var(--b21-surface); font-size: 1.1em; font-weight: 700; line-height: 1; }
    .stepper button:disabled { opacity: .4; cursor: default; }
    .stepper input { width: 4em; min-height: 44px; height: 2.6em; text-align: center; font-weight: 700; font-size: 1.15em; font-variant-numeric: tabular-nums; }
    .txt, .stepper input, select { border: 1px solid var(--b21-border); border-radius: .6em; background: var(--b21-surface); }
    .txt { width: 100%; min-height: 44px; height: 2.7em; padding: 0 .8em; user-select: text; -webkit-user-select: text; }
    .txt::placeholder { color: var(--b21-muted); }
    select { min-height: 44px; max-width: 100%; padding: 0 .5em; }
    .chips { display: flex; flex-wrap: wrap; gap: .45em; }
    .chips button { min-height: 44px; padding: .3em .85em; border: 1px solid var(--b21-border); border-radius: 999px; background: var(--b21-surface); font-weight: 600; }
    .chips button[aria-pressed="true"], .txt.on { border-color: var(--b21-accent); box-shadow: inset 0 0 0 1px var(--b21-accent); background: var(--b21-accent-soft); }
    .chips + .txt { margin-top: .5em; }
    .sw { flex: none; position: relative; width: 52px; height: 32px; padding: 0; border: 0; border-radius: 999px; background: var(--b21-muted); }
    .sw::before { content: ""; position: absolute; inset: -8px -4px; }
    .sw::after { content: ""; position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); transition: transform .15s; }
    .sw[aria-checked="true"] { background: var(--b21-accent); }
    .sw[aria-checked="true"]::after { transform: translateX(20px); }
    footer { flex: none; display: flex; justify-content: center; padding: .6em 1em; border-top: 1px solid var(--b21-border); }
    .start { min-width: min(14em, 100%); min-height: 48px; padding: .4em 1.6em; border: 0; border-radius: 999px; background: var(--b21-accent); color: var(--b21-on-accent); font-weight: 750; font-size: 1.15em; }
    @media (max-height: 260px) { header { min-height: 0; padding: 0 .3em; } footer { padding: .2em 1em; } .start { min-height: 40px; } .top img { display: none; } .body { padding: .5em .7em; } }
  ` }));
  const view = h('div', { class: 'screen' });
  shadow.appendChild(view);
  // (A paste here is this box's, never a new window on the board.)
  view.addEventListener('paste', e => e.stopPropagation());
  view.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); leave(); } });

  let leave = () => {};
  const pic = m => h('img', { src: 'pics/' + m.key + '.webp', alt: '', draggable: 'false', decoding: 'async' });
  const head = (title, icon, label, go) => {
    leave = go || (() => {});
    const b = go && h('button', { class: 'round', type: 'button', 'aria-label': label, title: label, html: icon, on: { click: go } });
    return h('header', { class: icon === BACK ? 'back' : '' }, icon === BACK ? b : null, h('h1', { tabindex: '-1', text: title }), icon === BACK ? null : b);
  };
  // (The heading takes the focus, so a screen reader starts there and no touch keyboard opens. Never as the page loads.)
  const show = (...parts) => { const first = !view.firstChild && host.needed(); view.replaceChildren(...parts); if (!first) view.querySelector('h1').focus({ preventScroll: true }); };

  // ---- Choose a mode: a tile for each, under its category.
  function pick() {
    const now = host.play(), body = h('div', { class: 'body' });
    for (const cat of L.CATS) {
      const list = L.MODES.filter(m => m.cat === cat.key);
      if (!list.length) continue;
      body.append(h('h2', { text: t(cat.label) }), h('div', { class: 'grid' }, list.map(m => h('button', {
        class: 'tile', type: 'button', 'data-mode': m.key, 'aria-current': String(!!now && now.mode === m.key), on: { click: () => settings(m, null) }
      }, pic(m), h('span', { text: t(m.name) })))));
    }
    show(head(t('choose'), CLOSE, t('close'), now ? host.close : null), body);
  }

  // ---- A mode's settings. now: the ones that play, or null for a mode just chosen, which starts with the ones it had last.
  function settings(m, now) {
    const last = now || host.recent().find(r => r.mode === m.key), p = host.read(last || { mode: m.key });
    let goalSet = !!last;   // (the teacher chose the goal. Until then it follows the reward's letters, where a mode spells it.)
    const body = h('div', { class: 'body' }), max = m.rewardMax || L.WORDS_MAX;
    const field = (label, hint, ...kids) => h('div', { class: 'field' }, h('span', { class: 'label', text: label }, hint ? h('span', { class: 'hint', text: hint }) : null), ...kids);

    // The goal.
    const range = () => L.range(m, p.opts), input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '5', 'aria-label': t('goal') });
    const by = () => (range()[2] > 100 ? 10 : 1);
    const goalTo = n => { const [lo, , hi] = range(); p.goal = clamp(Math.round(n), lo, hi); drawGoal(); };
    const nudge = d => () => { goalSet = true; const k = by(); goalTo(d > 0 ? Math.floor(p.goal / k + 1) * k : Math.ceil(p.goal / k - 1) * k); };
    const less = h('button', { type: 'button', 'aria-label': t('goal.less'), text: '−', on: { click: nudge(-1) } }), more = h('button', { type: 'button', 'aria-label': t('goal.more'), text: '+', on: { click: nudge(1) } });
    const typed = () => { const n = parseInt(input.value.replace(/\D/g, ''), 10); if (Number.isFinite(n)) { goalSet = true; goalTo(n); } else drawGoal(); };
    function drawGoal() { const [lo, , hi] = range(); input.value = num(p.goal); less.disabled = p.goal <= lo; more.disabled = p.goal >= hi; }
    input.addEventListener('change', typed);
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

    // The reward: a ready-made line, or the teacher's own words.
    const own = h('input', { class: 'txt own', type: 'text', maxlength: String(max), autocomplete: 'off', placeholder: t('reward.own'), 'aria-label': t('reward.own') });
    own.value = p.words.reward || '';
    const chips = L.REWARDS.map(r => h('button', { type: 'button', 'data-reward': r.key, text: t(r.label), on: { click: () => { p.reward = r.key; drawReward(); } } }));
    const words = () => (p.reward === 'own' ? own.value : t(L.rewardBy[p.reward].label));
    function drawReward() {
      chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.reward === p.reward)));
      own.classList.toggle('on', p.reward === 'own');
      if (m.letters && !goalSet) goalTo((words().slice(0, max).match(/[\p{L}\p{N}]/gu) || []).length || range()[1]);
    }
    own.addEventListener('input', () => { p.reward = own.value.trim() ? 'own' : p.reward === 'own' ? L.REWARDS[0].key : p.reward; drawReward(); });
    own.addEventListener('focus', () => { if (own.value.trim() && p.reward !== 'own') { p.reward = 'own'; drawReward(); } });
    own.addEventListener('keydown', e => { if (e.key === 'Enter') own.blur(); });

    // The mode's own options.
    const option = o => {
      const label = t(o.label), hint = o.hint ? t(o.hint) : '';
      if (o.text) {
        const i = h('input', { class: 'txt', type: 'text', maxlength: String(o.text), autocomplete: 'off', placeholder: o.ghost ? t(o.ghost) : '', 'aria-label': label, 'data-opt': o.key });
        i.value = p.words[o.key] || '';
        i.addEventListener('input', () => { p.words[o.key] = i.value; });
        return field(label, hint, i);
      }
      if (!o.values) {
        const b = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-label': label, 'aria-checked': String(p.opts[o.key]), 'data-opt': o.key });
        b.addEventListener('click', () => { p.opts[o.key] = !p.opts[o.key]; b.setAttribute('aria-checked', String(p.opts[o.key])); });
        return h('div', { class: 'field row' }, h('span', { class: 'label', text: label }, hint ? h('span', { class: 'hint', text: hint }) : null), b);
      }
      const name = v => (o.values[v] ? t(o.values[v]) : v);
      const set = v => { const was = range(); p.opts[o.key] = v; const r = range(); if (r !== was) { goalSet = true; goalTo(r[1]); } drawGoal(); };
      if (o.pick || Object.keys(o.values).length > 7) {
        const s = h('select', { 'aria-label': label, 'data-opt': o.key }, Object.keys(o.values).map(v => h('option', { value: v, text: name(v) })));
        s.value = p.opts[o.key];
        s.addEventListener('change', () => set(s.value));
        return field(label, hint, s);
      }
      const list = Object.keys(o.values).map(v => h('button', { type: 'button', 'data-opt': o.key, 'data-value': v, 'aria-pressed': String(p.opts[o.key] === v), text: name(v) }));
      list.forEach(b => b.addEventListener('click', () => { set(b.dataset.value); list.forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
      return field(label, hint, h('div', { class: 'chips', role: 'group', 'aria-label': label }, list));
    };

    // What a mode keeps between rounds, such as a shelf of pets, goes only when the teacher says so here.
    let empty = false;
    const keeps = () => {
      const b = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-label': t(m.keeps), 'aria-checked': 'false', 'data-opt': 'keeps' });
      b.addEventListener('click', () => { empty = !empty; b.setAttribute('aria-checked', String(empty)); });
      return h('div', { class: 'field row' }, h('span', { class: 'label', text: t(m.keeps) }), b);
    };

    body.appendChild(h('div', { class: 'set' },
      h('div', { class: 'top' }, pic(m), field(t('goal'), '', h('div', { class: 'stepper' }, less, input, more))),
      field(t('reward'), '', h('div', { class: 'chips', role: 'group', 'aria-label': t('reward') }, chips), own),
      m.opts.map(option), m.keeps && host.keeps(m.key) ? keeps() : null));
    const go = h('button', { class: 'start', type: 'button', text: t('b21.start'), on: { click: () => { typed(); p.words.reward = own.value; host.begin(p, now ? 'going' : 'new', empty); } } });
    show(head(t(m.name), now ? CLOSE : BACK, now ? t('close') : t('goBack'), now ? host.close : pick), body, h('footer', {}, go));
    drawGoal(); drawReward();
  }

  self.CARROTS_SCREENS = {
    open(which) { const p = host.play(); if (which === 'settings' && p) settings(L.byKey[p.mode], p); else pick(); },
    close() { leave = () => {}; view.replaceChildren(); }
  };
})();
