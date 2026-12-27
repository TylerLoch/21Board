/*
 * Carrots: the two screens for the teacher. "Try first" is a list of every mode, with one playing beside it. Then "Live",
 * the settings of the one chosen, with the mode running as the teacher sets it. Only this file knows how they look. They
 * live in a shadow root, so a mode's CSS never reaches them, nor theirs a mode.
 *
 * The shell (carrots.js) opens them and closes them:
 *   open('pick')       every mode, by category.
 *   open('settings')   the settings of the mode that plays.
 *   close()            the screen goes.
 * They ask the shell, window.Carrots.host, for what plays (play), the keys of the last 5 modes (recent), the settings a mode
 * had last in this window (last), and settings checked and filled in (read). Nothing is saved while they're open. They hand
 * back { mode, goal, reward, opts, words } once, with begin(settings, how, empty): 'pick' starts the mode, or carries on when
 * the class left it partway, and 'going' changes the one that plays and keeps its steps. empty: the mode forgets what it
 * kept, such as its shelf.
 *
 * Sizes, by the room there is: S is one thing at a time, the list and then the mode, and the settings with no mode beside
 * them. M and L show both. T is an M taller than it's wide. Past 1000 × 700, everything grows with the window, so it reads
 * from the back of the room. A size in the CSS here is in u: 1 px, or more in a big window. 48u is what a finger needs.
 */
(() => {
  'use strict';
  const L = self.CARROTS_LIST, C = window.Carrots, { h, t, clamp, num } = C, host = C.host, ui = Board21.ui;
  const box = document.getElementById('crScreen'), shadow = box.attachShadow({ mode: 'open' });
  const ICONS = {
    team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    goal: '<path d="M4 22v-7M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>',
    reward: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    silly: '<circle cx="12" cy="12" r="10"/><path d="M18 13a6 6 0 0 1-12 0zM8 8.5l2 1-2 1M16 8.5l-2 1 2 1"/>',
    calm: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    mystery: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4M12 17.5h.01"/>',
    journey: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    recent: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M8 16h.01M16 16h.01M12 12h.01" stroke-width="3"/>',
    find: '<circle cx="11" cy="11" r="7.5"/><path d="M21 21l-4.6-4.6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const ic = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
  const CSS = `
    :host { all: initial; position: absolute; inset: 0; }
    *, *::before, *::after { box-sizing: border-box; min-width: 0; }
    [hidden] { display: none !important; }
    .screen {
      --u: 1px; --mix: 15%; --kd: 0%;
      position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--b21-bg); color: var(--b21-text);
      font: 16u/1.3 var(--b21-font); -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; touch-action: manipulation;
    }
    .screen.dark { --mix: 24%; --kd: 35%; }
    button, input, select { font: inherit; color: inherit; margin: 0; }
    button { cursor: pointer; }
    h1, h2, p { margin: 0; }
    h1, h2 { outline: none !important; }
    :focus-visible { outline: 3u solid var(--b21-text); outline-offset: -3u; }
    :is(.go:not(.op), .li[aria-current="true"], .cp[aria-current="true"]):focus-visible { outline-color: var(--b21-on-accent); }
    .ic { width: 1.2em; height: 1.2em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; display: block; pointer-events: none; }
    img { display: block; pointer-events: none; object-fit: cover; background: var(--b21-surface-2); }

    /* The heading, with the widget's own tile beside it */
    .h { flex: none; display: flex; align-items: center; gap: 6u; min-height: 56u; padding: 4u 6u 4u 12u; }
    .h h1, .h h2 { flex: 1; font-size: 20u; line-height: 1.12; font-weight: 750; letter-spacing: -.01em; }
    .mark { flex: none; width: 36u; height: 36u; padding: 5u; margin-right: 4u; border-radius: 22%; background: #0f766e; color: #fff; }
    .mark svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .ib { flex: none; width: 48u; height: 48u; padding: 0; border: 0; border-radius: 12u; background: none; display: grid; place-items: center; }
    .ib .ic { width: 26u; height: 26u; }
    .ib:hover, .li:hover, .hit:hover img { background: var(--b21-surface-2); }
    .sup { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 9u; min-width: 48u; height: 48u; padding: 0 11u; border: 0; border-radius: 999u; background: var(--b21-accent-soft); color: var(--b21-accent); font-size: 16u; font-weight: 700; white-space: nowrap; }
    .sup .ic { width: 26u; height: 26u; }
    .sup span { display: none; }
    .L .sup { padding: 0 18u 0 14u; }
    .L .sup span { display: inline; }
    .L .h { min-height: 62u; padding: 6u 10u 4u 16u; }
    .L .h h1, .L .h h2 { font-size: 24u; }
    .L .mark { width: 42u; height: 42u; padding: 6u; margin-right: 6u; }
    .S .h { min-height: 50u; padding: 2u 2u 0 8u; gap: 2u; }
    .S .h h1, .S .h h2 { font-size: 17u; }
    .S .mark { width: 30u; height: 30u; padding: 4u; }
    .S .ib, .S .sup { width: 44u; min-width: 44u; height: 46u; padding: 0; }

    /* The categories, a tap apart. Search takes their place. */
    .bar { flex: none; position: relative; border-bottom: 1u solid var(--b21-border); }
    .chs { display: flex; gap: 6u; padding: 2u 10u 8u; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; touch-action: pan-x; }
    .chs::-webkit-scrollbar { display: none; }
    .chs.ml { mask-image: linear-gradient(90deg, transparent, #000 36u); -webkit-mask-image: linear-gradient(90deg, transparent, #000 36u); }
    .chs.mr { mask-image: linear-gradient(270deg, transparent, #000 36u); -webkit-mask-image: linear-gradient(270deg, transparent, #000 36u); }
    .chs.ml.mr { mask-image: linear-gradient(90deg, transparent, #000 36u, #000 calc(100% - 36u), transparent); -webkit-mask-image: linear-gradient(90deg, transparent, #000 36u, #000 calc(100% - 36u), transparent); }
    .cp { flex: none; min-width: 48u; height: 46u; padding: 0 11u; border: 2u solid var(--b21-border); border-radius: 14u; background: var(--b21-bg); font-size: 15u; font-weight: 700; white-space: nowrap; }
    .cp[aria-current="true"] { border-color: var(--b21-accent); background: var(--b21-accent); color: var(--b21-on-accent); }
    .L .chs { padding-inline: 16u; }
    .S .chs { padding: 0 8u 6u; }
    .S .cp { height: 44u; }
    .sf { display: flex; align-items: center; gap: 8u; height: 48u; margin: 0 10u 8u; padding: 0 2u 0 14u; border: 2u solid var(--b21-border); border-radius: 16u; background: var(--b21-bg); }
    .sf:focus-within { border-color: var(--b21-accent); }
    .sf > .ic { width: 22u; height: 22u; color: var(--b21-muted); }
    .sf input { flex: 1; height: 42u; padding: 0; border: 0; outline: 0; background: none; font-size: 17u; user-select: text; -webkit-user-select: text; }
    .sf input::placeholder, .tx::placeholder { color: var(--b21-muted); opacity: 1; }
    .sf .ib { width: 46u; height: 42u; }

    /* Try first: the list, and the mode playing beside it */
    .two { flex: 1; min-height: 0; display: flex; }
    .ls { flex: 0 0 clamp(196u, 36%, 240u); position: relative; overflow-y: auto; overscroll-behavior: contain; border-right: 1u solid var(--b21-border); scrollbar-width: thin; touch-action: pan-y; }
    .lh { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 8u; min-height: 34u; padding: 3u 10u; background: var(--b21-surface); border-bottom: 1u solid var(--b21-border); font-size: 15u; font-weight: 750; line-height: 1.15; }
    .lh .ic { width: 18u; height: 18u; color: color-mix(in srgb, var(--k), #fff var(--kd)); }
    .li { display: flex; align-items: center; gap: 9u; width: 100%; min-height: 52u; padding: 4u 8u; border: 0; background: none; font-size: 15u; font-weight: 600; line-height: 1.15; text-align: left; overflow-wrap: anywhere; }
    .li img { flex: none; width: 56u; height: 42u; border-radius: 8u; box-shadow: 0 0 0 1u var(--b21-border); }
    .li[aria-current="true"] { background: var(--b21-accent); color: var(--b21-on-accent); }
    .L .ls { flex-basis: 320u; }
    .L .lh { min-height: 40u; padding-inline: 16u; font-size: 17u; }
    .L .li { min-height: 60u; gap: 14u; padding: 5u 14u; font-size: 18u; }
    .L .li img { width: 67u; height: 50u; }
    .S .ls { flex: 1; border: 0; }
    .M .li { font-size: 14.5u; gap: 8u; }
    .M .li img { width: 48u; height: 36u; }
    .pv { flex: 1; display: flex; flex-direction: column; gap: 8u; padding: 8u; overflow: hidden; }
    .pvf { position: relative; flex: 0 1 auto; width: 100%; aspect-ratio: 1; min-height: 60u; border-radius: 12u; overflow: hidden; box-shadow: 0 0 0 1u var(--b21-border); background: var(--b21-surface-2); }
    .pvf img, .lvf > img { position: absolute; left: 0; top: var(--under, 0px); width: 100%; height: calc(100% - var(--under, 0px)); }
    iframe { position: absolute; left: 0; top: var(--under, 0px); border: 0; transform-origin: 0 0; pointer-events: none; opacity: 0; transition: opacity .16s; background: var(--b21-bg); }
    iframe.on { opacity: 1; }
    .pvb { flex: none; display: grid; gap: 8u; }
    .pvb h2 { font-size: 19u; line-height: 1.15; font-weight: 750; }
    .pvb p { margin-top: 3u; font-size: 15u; line-height: 1.3; }
    .go { flex: none; min-height: 52u; padding: 4u 24u; border: 0; border-radius: 999u; background: var(--b21-accent); color: var(--b21-on-accent); font-size: 18u; font-weight: 750; line-height: 1.15; }
    .go:active, .cp:active, .ib:active { transform: scale(.97); }
    .L .pv { padding: 14u; gap: 12u; }
    .L .pvb { gap: 10u; }
    .L .pvb h2 { font-size: 24u; }
    .L .pvb p { font-size: 17u; }
    .L.W .pv { padding: 18u; gap: 14u; }
    .L.W .pvb { grid-template-columns: 1fr auto; align-items: center; gap: 20u; }
    .L.W .pvb h2 { font-size: 32u; }
    .L.W .pvb p { font-size: 20u; }
    .L.W .pvb .go { min-height: 64u; padding-inline: 40u; font-size: 22u; }
    /* Taller than wide, such as an iPad held up: the mode over the list. */
    .T .two { flex-direction: column-reverse; }
    .T .ls { flex: 1 1 0; min-height: 0; border-right: 0; border-top: 1u solid var(--b21-border); }
    .T .pv { flex: none; }
    .T .pvf { aspect-ratio: 16 / 9; }
    .T .li { font-size: 16u; }
    .T .li img { width: 56u; height: 42u; }
    /* In a small window, the list first. A tap turns to the mode. */
    .h.look { display: none; }
    .S .pv { display: none; }
    .S.looking .h.pick, .S.looking .bar, .S.looking .ls { display: none; }
    .S.looking .h.look { display: flex; padding: 2u 6u 2u 2u; gap: 4u; }
    .S.looking .pv { display: flex; padding: 0; gap: 0; }
    .S .h.look .go { min-height: 44u; padding: 2u 18u; font-size: 16u; }
    .S .pvf { flex: 1 1 0; aspect-ratio: auto; border-radius: 0; box-shadow: none; }
    .S .pvb { padding: 5u 10u 7u; }
    .S .pvb h2, .S .pvb .go { display: none; }
    .S .pvb p { margin: 0; font-size: 14.5u; }

    /* What Search finds */
    .hits { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 10u; touch-action: pan-y; scrollbar-width: thin; }
    .gg { display: grid; gap: 12u 10u; grid-template-columns: repeat(auto-fill, minmax(118u, 1fr)); }
    .hit { display: flex; flex-direction: column; gap: 5u; padding: 0; border: 0; border-radius: 12u; background: none; font-size: 15u; font-weight: 650; line-height: 1.15; text-align: center; overflow-wrap: anywhere; }
    .hit img { width: 100%; height: auto; aspect-ratio: 4 / 3; border-radius: 11u; box-shadow: 0 0 0 1u var(--b21-border); }
    .hit span { width: 100%; }
    .L .hits { padding: 14u 16u; }
    .L .gg { gap: 14u; grid-template-columns: repeat(auto-fill, minmax(140u, 1fr)); }
    .L .hit { font-size: 16u; }
    .S .gg { grid-template-columns: repeat(auto-fill, minmax(114u, 1fr)); }
    .S .hit { font-size: 14.5u; }
    .none { padding: 18u 8u; font-size: 17u; text-align: center; color: var(--b21-muted); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

    /* Live: the mode as it's set, and its settings */
    .lv { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .lvf { position: relative; flex: 0 0 42%; overflow: hidden; background: var(--b21-surface-2); border-bottom: 1u solid var(--b21-border); }
    .lvh { position: absolute; left: 6u; top: 6u; z-index: 2; display: flex; gap: 6u; align-items: center; max-width: calc(100% - 12u); }
    .lvh .ib, .lvh h1 { background: var(--b21-bg); box-shadow: 0 0 0 1u var(--b21-border), 0 1u 5u rgba(0, 0, 0, .3); }
    .lvh .sup { box-shadow: 0 1u 5u rgba(0, 0, 0, .3), inset 0 0 0 99u var(--b21-accent-soft); background: var(--b21-bg); }
    .lvh h1 { padding: 8u 14u; border-radius: 20u; font-size: 16u; line-height: 1.15; font-weight: 700; }
    .lvr { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .sb { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8u 14u 12u; display: flex; flex-direction: column; gap: 10u; scrollbar-width: thin; touch-action: pan-y; }
    .sb > * { flex: none; }
    .L .lv { flex-direction: row; }
    .L .lvf { flex: 1; border-bottom: 0; border-right: 1u solid var(--b21-border); }
    .L .lvh h1 { padding: 11u 18u; font-size: 20u; border-radius: 24u; }
    .L .lvr { flex: 0 0 420u; }
    .L .sb { padding: 18u 22u; gap: 18u; }
    .S .lvf { flex: none; display: flex; align-items: center; gap: 6u; min-height: 50u; padding: 2u 6u 2u 2u; background: none; }
    .S .lvf > img { position: static; order: 1; flex: none; width: 48u; height: 36u; border-radius: 8u; box-shadow: 0 0 0 1u var(--b21-border); }
    .S .lvh { display: contents; }
    .S .lvh > * { box-shadow: none; }
    .S .lvh h1 { order: 2; flex: 1; padding: 0 4u; border-radius: 0; font-size: 16u; }
    .S .lvh .sup { order: 3; }
    .f { display: grid; gap: 6u; }
    .fl { font-size: 16u; font-weight: 700; line-height: 1.25; }
    .L .fl { font-size: 18u; }
    .fl small { display: block; margin-top: 1u; font-size: 14u; font-weight: 450; line-height: 1.25; color: var(--b21-muted); }
    .L .fl small { font-size: 15u; }
    .fr { display: flex; align-items: center; justify-content: space-between; gap: 6u 12u; min-height: 48u; }
    .fr > .fl { flex: 1 1 auto; }
    .stp { flex: none; display: flex; align-items: center; gap: 4u; }
    .stp button { width: 52u; height: 48u; padding: 0; border: 0; border-radius: 14u; background: var(--b21-surface-2); display: grid; place-items: center; }
    .stp button .ic { width: 26u; height: 26u; stroke-width: 2.6; }
    .stp button:disabled { opacity: .35; cursor: default; }
    .stp input { width: 76u; height: 48u; padding: 0; border: 0; border-radius: 12u; background: none; text-align: center; font-size: 26u; font-weight: 800; font-variant-numeric: tabular-nums; user-select: text; -webkit-user-select: text; }
    .L .stp button { width: 60u; height: 56u; }
    .qk { flex: none; display: flex; gap: 6u; }
    .qk button, .rw button { min-width: 48u; min-height: 48u; padding: 2u 8u; border: 2u solid var(--b21-border); border-radius: 14u; background: var(--b21-bg); font-size: 16u; font-weight: 650; line-height: 1.15; }
    .qk button[aria-pressed="true"], .rw button[aria-pressed="true"] { border-color: var(--b21-accent); background: var(--b21-accent-soft); color: var(--b21-accent); }
    .goal { flex-wrap: wrap; }
    .L .goal .qk, .N .goal .qk { order: 1; flex: 1 1 100%; }
    .L .qk button, .N .qk button { flex: 1; }
    .S .qk { display: none; }
    .rw { display: flex; flex-wrap: wrap; gap: 6u; }
    .rw button { flex: 1 1 28%; min-width: max-content; padding-inline: 6u; font-size: 15.5u; white-space: nowrap; }
    .L .rw button { flex-basis: 30%; min-height: 54u; font-size: 17u; }
    .S .rw button { flex-basis: 40%; font-size: 15u; }
    .tx, .sl { width: 100%; height: 48u; padding: 0 12u; border: 2u solid var(--b21-border); border-radius: 14u; background: var(--b21-bg); color: var(--b21-text); font-size: 17u; }
    .tx { user-select: text; -webkit-user-select: text; }
    .tx:focus, .tx.on { border-color: var(--b21-accent); outline: 0; }
    .tx.on { background: var(--b21-accent-soft); }
    .L .tx, .L .sl { height: 54u; font-size: 18u; }
    .fr .sl { flex: none; width: auto; max-width: 58%; }
    .fr.typed { flex-wrap: wrap; }
    .fr.typed .fl { flex: 1 1 90u; }
    .fr.typed .tx { flex: 1 1 210u; }
    .sg { display: flex; flex-wrap: wrap; gap: 4u; padding: 3u; border-radius: 14u; background: var(--b21-surface-2); }
    .sg button { flex: 1 1 auto; min-width: 48u; min-height: 48u; padding: 2u 10u; border: 0; border-radius: 11u; background: none; font-size: 16u; font-weight: 650; line-height: 1.15; }
    .sg button[aria-pressed="true"] { background: var(--b21-bg); color: var(--b21-accent); box-shadow: 0 1u 3u rgba(0, 0, 0, .2); }
    .sw { flex: none; position: relative; width: 62u; height: 48u; padding: 0; border: 0; background: none; }
    .sw::before { content: ""; position: absolute; inset: 8u 3u; border-radius: 16u; background: var(--b21-muted); }
    .sw::after { content: ""; position: absolute; left: 7u; top: 12u; width: 24u; height: 24u; border-radius: 50%; background: #fff; box-shadow: 0 1u 2u rgba(0, 0, 0, .3); transition: transform .15s; }
    .sw[aria-checked="true"]::before { background: var(--b21-accent); }
    .sw[aria-checked="true"]::after { transform: translateX(24u); }
    .ft { flex: none; display: flex; gap: 10u; padding: 6u 12u; border-top: 1u solid var(--b21-border); }
    .ft .go { flex: 1; }
    .ft .op { flex: 0 1 auto; padding-inline: 20u; background: var(--b21-surface-2); color: var(--b21-text); font-size: 16u; }
    .L .ft { padding: 12u 20u; }
    .L .ft .go { min-height: 60u; font-size: 22u; }
    .S .ft { padding: 5u 8u; }
    .S .ft .go { min-height: 46u; }
    .less iframe, .less .sw::after { transition: none; }
  `.replace(/(-?\d*\.?\d+)u\b/g, 'calc(var(--u) * $1)');
  shadow.appendChild(h('style', { text: CSS }));
  const view = h('div', { class: 'screen M' });
  shadow.appendChild(view);
  const $ = (q, r = view) => r.querySelector(q), $$ = (q, r = view) => [...r.querySelectorAll(q)];
  // (A paste here is this box's, never a new window on the board.)
  view.addEventListener('paste', e => e.stopPropagation());
  view.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); leave(); } });

  // ---- The size
  let size = '', scr = '';
  function fit() {
    // The board's own buttons can sit over a corner, as ▦ does on a full board: the screen ends clear of them.
    const c = ((Board21.context || {}).window || {}).corners || {}, off = (b, gap) => (b && (b.left || b.right) ? clamp(Number(b.height) || 0, 0, 2000) + gap : 0) + 'px';
    view.style.bottom = off(c, 6); view.style.top = off(c.top, 4);
    const w = view.clientWidth, hh = view.clientHeight;
    if (!w || !hh) return;
    const tall = hh > w * 1.2, u = clamp(tall ? Math.min(w / 640, hh / 900) : Math.min(w / 1000, hh / 700), 1, 4), W = w / u, H = hh / u, was = size;
    size = W < 380 || H < 360 ? 'S' : !tall && W >= 700 && H >= 430 ? 'L' : 'M';
    view.style.setProperty('--u', u + 'px');
    for (const k of ['S', 'M', 'L']) view.classList.toggle(k, k === size);
    view.classList.toggle('W', W >= 900); view.classList.toggle('N', W < 480); view.classList.toggle('T', tall && size === 'M');
    if (scr === 'pick') chipEdges(); else if (scr === 'settings') more();
    if (was !== size) play(); else frameSize();
  }
  new ResizeObserver(fit).observe(view);
  Board21.on('resize', fit);
  const looks = () => { view.classList.toggle('dark', Board21.theme === 'dark'); view.classList.toggle('less', Board21.lessMotion); };
  const slide = (el, to) => el.scrollTo({ ...to, behavior: Board21.lessMotion ? 'auto' : 'smooth' });

  // ---- Words
  const table = self.CARROTS_WORDS || {}, sayOf = m => (table[m.name + '.say'] ? m.name + '.say' : '');
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\p{M}’'ʼ]/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const lettersOf = (m, words) => (words.slice(0, m.rewardMax || L.WORDS_MAX).match(/[\p{L}\p{N}]/gu) || []).length;
  const catOf = m => L.CATS.find(c => c.key === m.cat) || L.CATS[0];
  const groups = L.CATS.map(c => ({ ...c, list: L.MODES.filter(m => m.cat === c.key) })).filter(c => c.list.length);
  // Search: every word typed starts a word of the name, the line, or the category, in the window's language or in English.
  // The ones whose name starts with it come first.
  let index = null;
  function find(q) {
    index = index || L.MODES.map(m => { const keys = [m.name, sayOf(m), catOf(m).label].filter(Boolean); return { m, names: [t(m.name), ui(m.name)].map(plain), words: keys.flatMap(k => plain(t(k) + ' ' + ui(k))) }; });
    const typed = plain(q), rank = x => (x.names.some(n => n.length && n[0].startsWith(typed[0])) ? 0 : x.names.some(n => n.some(w => w.startsWith(typed[0]))) ? 1 : 2);
    if (!typed.length) return groups.flatMap(c => c.list);
    const all = index.filter(x => typed.every(w => x.words.some(y => y.startsWith(w))));
    return [0, 1, 2].flatMap(r => all.filter(x => rank(x) === r)).map(x => x.m);
  }

  // ---- The mode that plays beside the list, and behind the settings: one frame, preview.html, over the mode's picture. It
  // shows once it's drawn. Where it can't reach this page, it never says so, and the picture stays.
  const pic = m => h('img', { src: 'pics/' + m.key + '.webp', alt: '', draggable: 'false', decoding: 'async' });
  let want = null, frame = null, playT = 0, seen = true;
  const drop = () => { clearTimeout(playT); $$('iframe').forEach(f => f.remove()); frame = null; };
  // what: { m, p, at, still }. p is the settings, at the steps so far. still: only the picture will do with Reduce motion.
  function show(what, wait) { want = what; clearTimeout(playT); playT = setTimeout(play, wait); }
  function play() {
    clearTimeout(playT);
    const slot = $('.pvf, .lvf');
    if (!want || !slot || document.hidden || !seen || !slot.clientWidth || (scr === 'settings' && size === 'S') || (want.still && Board21.lessMotion)) { drop(); return; }
    const old = $$('iframe'), f = h('iframe', { src: 'preview.html', title: '', tabindex: '-1', 'aria-hidden': 'true', inert: '' });
    frame = f;
    f.carrot = { ...host.sample(want.p, want.at), play: !Board21.lessMotion, zoom: 1, ready() { if (frame !== f) return; f.classList.add('on'); setTimeout(() => old.forEach(o => o.remove()), 170); } };
    frameSize();
    slot.insertBefore(f, slot.querySelector('.lvh'));
  }
  // A mode is made for 200 × 160 and up. In less, it's drawn at that, smaller.
  function frameSize() {
    const slot = $('.pvf, .lvf');
    if (!slot || !frame) return;
    // The title over the settings' one: words along a mode's top edge show under it (top in list.js), and so does the banner.
    const head = scr === 'settings' && size !== 'S' && slot.querySelector('.lvh'), title = head ? Math.ceil(head.offsetTop * 2 + head.offsetHeight) : 0, under = L.byKey[want.p.mode].top ? title : 0;
    slot.style.setProperty('--under', under + 'px');
    const w = slot.clientWidth, hh = slot.clientHeight - under, k = Math.min(1, w / 200, hh / 160) || 1;
    Object.assign(frame.style, { width: w / k + 'px', height: hh / k + 'px', transform: k < 1 ? `scale(${k})` : '' });
    frame.carrot.zoom = (Number(((Board21.context || {}).window || {}).zoom) || 1) * k;
    frame.carrot.top = (title - under) / k;
  }
  const inSight = new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on !== seen) { seen = on; if (scr) play(); } });
  inSight.observe(view);
  document.addEventListener('visibilitychange', () => { if (scr) play(); });
  for (const type of ['theme', 'motion']) Board21.on(type, () => { looks(); if (scr) play(); });

  // ---- Parts both screens have
  let leave = () => {};
  const button = (cls, icon, label, go, words) => h('button', { class: cls, type: 'button', 'aria-label': label, title: label, html: ic(icon) + (words ? '<span></span>' : ''), on: { click: go } });
  const surprise = (label, words, go) => { const b = button('sup', 'dice', label, go, true); b.querySelector('span').textContent = words; return b; };
  // (The heading takes the focus, so a screen reader starts there and no touch keyboard opens. Never as the page loads.)
  function put(name, ...parts) {
    const first = !view.firstChild && host.needed();
    drop(); want = null; scr = name;
    view.className = 'screen ' + (size || 'M');
    looks();
    view.replaceChildren(...parts);
    host.room(...(name === 'pick' ? [720, 530] : [600, 480]));
    fit();
    if (!first) $('h1').focus({ preventScroll: true });
  }
  // One not in Recent, and not the one here now.
  function lucky(but) {
    const recent = host.recent(), rest = L.MODES.filter(m => m !== but && !recent.includes(m.key)), from = rest.length ? rest : L.MODES;
    settings(from[Math.floor(Math.random() * from.length)], null, true);
  }

  // ---- Try first. at: what was here before the settings opened, so Back comes back to it: the row, the scroll, and the search.
  let at = null;
  function pick(back) {
    const now = host.play(), was = back && at, close = now ? host.close : null;
    const recent = host.recent().map(k => L.byKey[k]), all = (recent.length ? [{ key: 'recent', label: 'recent', color: '#5b6472', list: recent }] : []).concat(groups);
    at = was || { row: null, top: 0, looking: false, find: null };
    const row = (m, c) => h('button', { class: 'li', type: 'button', tabindex: '-1', 'data-mode': m.key, 'data-in': c.key, on: { click: () => look(m, c.key, true) } }, Object.assign(pic(m), { loading: 'lazy' }), h('span', { text: t(m.name) }));
    const list = h('div', { class: 'ls' }, all.map(c => h('section', { 'data-cat': c.key, 'aria-labelledby': 'cat-' + c.key },
      h('h2', { class: 'lh', id: 'cat-' + c.key, style: '--k:' + c.color, html: ic(c.key) + '<span></span>' }), c.list.map(m => row(m, c)))));
    all.forEach((c, i) => { list.children[i].querySelector('h2 span').textContent = t(c.label); });
    const chips = h('div', { class: 'chs' }, all.map(c => h('button', { class: 'cp', type: 'button', 'data-cat': c.key, text: t(c.label), on: { click: () => jump(c.key) } })));
    const input = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', maxlength: '40', placeholder: t('search'), 'aria-label': t('search') });
    const field = h('div', { class: 'sf', html: ic('find') }, input, button('ib', 'x', t('search.close'), () => search(null)));
    const slot = h('div', { class: 'pvf' }), name = h('h2'), line = h('p'), hits = h('div', { class: 'hits' }), said = h('div', { class: 'sr', role: 'status' });
    const choose = () => h('button', { class: 'go', type: 'button', text: t('pick'), on: { click: () => go(L.byKey[at.row.mode]) } });
    const small = h('h2', { tabindex: '-1' }), mark = h('span', { class: 'mark' }, document.querySelector('#crIdle svg').cloneNode(true));
    const pane = h('div', { class: 'pv' }, slot, h('div', { class: 'pvb' }, h('div', { 'aria-live': 'polite' }, name, line), choose()));
    const two = h('div', { class: 'two' }, list, pane), finding = () => at.find !== null;

    const go = m => settings(m, null);
    const toTop = () => { list.scrollTop = at.top; };   // (hidden, a list can lose its place)
    function look(m, group, tapped) {
      at.row = { mode: m.key, in: group };
      for (const b of $$('.li', list)) { const on = b.dataset.mode === m.key && b.dataset.in === group; b.setAttribute('aria-current', String(on)); b.tabIndex = on ? 0 : -1; }
      slot.replaceChildren(pic(m)); frame = null;
      name.textContent = small.textContent = t(m.name);
      const say = sayOf(m);
      line.textContent = say ? t(say) : ''; line.hidden = !say;
      if (tapped) { at.looking = true; view.classList.add('looking'); if (size === 'S') small.focus({ preventScroll: true }); }
      // (A short goal, so the end comes soon. One that spells its words keeps a step for each letter.)
      const goal = m.letters ? lettersOf(m, t(L.REWARDS[0].label)) : 6;
      if (!finding()) show({ m, p: host.read({ mode: m.key, goal }), at: 0, still: true }, tapped ? 260 : 60);
    }
    const toList = () => { at.looking = false; view.classList.remove('looking'); toTop(); play(); const b = $('.li[tabindex="0"]', list); if (b) b.focus(); };

    // A category's button brings its part of the list to the top. As the list scrolls, the one at the top is marked.
    let tapped = '';
    const mark1 = key => { for (const c of chips.children) { const on = c.dataset.cat === key; if (on && c.getAttribute('aria-current') !== 'true') slide(chips, { left: c.offsetLeft - (chips.clientWidth - c.offsetWidth) / 2 }); c.setAttribute('aria-current', String(on)); } };
    const spy = () => { const s = [...list.children], end = list.scrollTop + list.clientHeight >= list.scrollHeight - 2 && list.scrollTop > 0; mark1(tapped || (end ? s[s.length - 1] : s.filter(x => x.offsetTop <= list.scrollTop + 4).pop() || s[0]).dataset.cat); };
    function jump(key) { tapped = key; mark1(key); slide(list, { top: $(`section[data-cat="${key}"]`, list).offsetTop }); }
    list.addEventListener('scroll', () => { if (!list.clientHeight) return; at.top = list.scrollTop; spy(); }, { passive: true });
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) list.addEventListener(type, () => { tapped = ''; }, { passive: true });
    chips.addEventListener('scroll', chipEdges, { passive: true });
    chips.addEventListener('wheel', e => { if (e.deltaY && !e.deltaX) { chips.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    // The keyboard: Tab goes to the list once, the arrows go along it, and Enter plays the one it's on.
    list.addEventListener('keydown', e => {
      const rows = $$('.li', list), i = rows.indexOf(shadow.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1, PageDown: i + 6, PageUp: i - 6 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault();
      const b = rows[clamp(to, 0, rows.length - 1)];
      for (const r of rows) r.tabIndex = r === b ? 0 : -1;
      b.focus({ preventScroll: true });
      const top = b.offsetTop - b.parentNode.firstChild.offsetHeight;   // (clear of the heading that stays at the top)
      if (top < list.scrollTop) list.scrollTop = top; else if (b.offsetTop + b.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = b.offsetTop + b.offsetHeight - list.clientHeight;
    });

    function search(q, typing) {
      const was = finding();
      at.find = q;
      chips.hidden = two.hidden = q !== null; field.hidden = hits.hidden = q === null;
      $('.h.pick [data-find]', head).setAttribute('aria-expanded', String(q !== null));
      if (q === null) { if (was) { toTop(); drop(); look(L.byKey[at.row.mode], at.row.in); chipEdges(); $('.h.pick [data-find]').focus({ preventScroll: true }); } return; }
      if (!typing) { input.value = q; drop(); input.focus({ preventScroll: true }); }
      const got = find(q);
      hits.replaceChildren(got.length ? h('div', { class: 'gg' }, got.map(m => h('button', { class: 'hit', type: 'button', 'data-mode': m.key, on: { click: () => go(m) } }, Object.assign(pic(m), { loading: 'lazy' }), h('span', { text: t(m.name) })))) : h('p', { class: 'none', text: t('search.none') }));
      hits.scrollTop = 0;
      said.textContent = !q.trim() ? '' : got.length ? t('search.found', { n: got.length }) : t('search.none');
    }
    input.addEventListener('input', () => search(input.value, true));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

    const finder = button('ib', 'find', t('search'), () => search(finding() ? null : ''));
    finder.dataset.find = '';
    const head = h('div', {}, h('div', { class: 'h pick' }, mark, h('h1', { tabindex: '-1', text: t('choose') }), finder, surprise(t('surpriseMe'), t('surpriseMe'), () => lucky(null)), close ? button('ib', 'x', t('close'), close) : null),
      h('div', { class: 'h look' }, button('ib', 'back', t('goBack'), toList), small, choose()));
    put('pick', head, h('div', { class: 'bar' }, chips, field), two, hits, said);
    leave = () => { if (finding()) search(null); else if (size === 'S' && at.looking) toList(); else if (close) close(); };
    field.hidden = hits.hidden = true;

    // The first one plays: in Recent, the last one started.
    const from = at.row && all.some(c => c.key === at.row.in && c.list.some(m => m.key === at.row.mode)) ? at.row : { mode: all[0].list[0].key, in: all[0].key };
    look(L.byKey[from.mode], from.in);
    view.classList.toggle('looking', at.looking);
    toTop(); spy(); chipEdges();
    if (finding()) search(at.find);
    else if (was && size !== 'S') $('.li[tabindex="0"]', list).focus({ preventScroll: true });
  }
  // The row of categories fades where there's more of it.
  function chipEdges() {
    const c = $('.chs');
    if (!c) return;
    c.classList.toggle('ml', c.scrollLeft > 2); c.classList.toggle('mr', c.scrollLeft + c.clientWidth < c.scrollWidth - 2);
  }

  // ---- Live: a mode's settings. now: the ones that play, or null for a mode just chosen, which starts with the ones it had
  // last in this window. dice: it came by surprise, so another can.
  function more() { const s = $('.sb'), b = $('.op'); if (s && b) b.hidden = s.scrollHeight - s.clientHeight < 12 || size === 'L'; }
  function settings(m, now, dice) {
    const last = now || host.last(m.key), p = host.read(last || { mode: m.key });
    let goalSet = !!last;   // (the teacher chose the goal. Until then it follows the words' letters, where a mode spells them.)
    const max = m.rewardMax || L.WORDS_MAX;
    const field = (label, hint, ...kids) => h('div', { class: 'f' }, h('span', { class: 'fl', text: label }, hint ? h('small', { text: hint }) : null), ...kids);
    const line = (label, hint, ...kids) => h('div', { class: 'fr' }, h('span', { class: 'fl', text: label }, hint ? h('small', { text: hint }) : null), ...kids);
    // The mode with what's set now: a little before the goal, or at it when its words changed, so they're there to read.
    const live = (end, wait = 380) => { const x = host.read({ ...p, words: { ...p.words, reward: own.value } }); show({ m, p: x, at: end ? x.goal : Math.max(Math.round(x.goal * .5), x.goal - 6) }, wait); };

    // The goal. The three beside it are ones a class often picks.
    const range = () => L.range(m, p.opts), input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '5', 'aria-label': t('goal') });
    const by = () => (range()[2] > 100 ? 10 : 1);
    const goalTo = n => { const [lo, , hi] = range(), was = p.goal; p.goal = clamp(Math.round(n), lo, hi); drawGoal(); if (p.goal !== was) live(false); };
    const nudge = d => () => { goalSet = true; const k = by(); goalTo(d > 0 ? Math.floor(p.goal / k + 1) * k : Math.ceil(p.goal / k - 1) * k); };
    const less = h('button', { type: 'button', 'aria-label': t('goal.less'), html: ic('minus'), on: { click: nudge(-1) } }), plus = h('button', { type: 'button', 'aria-label': t('goal.more'), html: ic('plus'), on: { click: nudge(1) } });
    const quick = h('div', { class: 'qk', role: 'group', 'aria-label': t('goal') });
    const typed = () => { const n = parseInt(input.value.replace(/\D/g, ''), 10); if (Number.isFinite(n)) { if (n !== p.goal) goalSet = true; goalTo(n); } else drawGoal(); };
    function drawGoal() {
      const [lo, first, hi] = range(), some = (hi > 500 ? [50, 100, 500] : hi >= 60 ? [10, 20, 50] : first >= 20 ? [10, 20, 30] : [5, 10, 20]).filter(n => n >= lo && n <= hi);
      input.value = num(p.goal); less.disabled = p.goal <= lo; plus.disabled = p.goal >= hi;
      if ([...quick.children].map(b => b.dataset.goal).join() !== some.join()) quick.replaceChildren(...some.map(n => h('button', { type: 'button', 'data-goal': n, text: num(n), on: { click: () => { goalSet = true; goalTo(n); } } })));
      for (const b of quick.children) b.setAttribute('aria-pressed', String(+b.dataset.goal === p.goal));
    }
    input.addEventListener('change', typed);
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

    // The finish line: what the class reads at the goal. A ready-made one, or the teacher's own words.
    const own = h('input', { class: 'tx own', type: 'text', maxlength: String(max), autocomplete: 'off', placeholder: t('reward.own'), 'aria-label': t('reward.own') });
    own.value = p.words.reward || '';
    const chips = L.REWARDS.map(r => h('button', { type: 'button', 'data-reward': r.key, text: t(r.label), on: { click: () => { p.reward = r.key; drawReward(); live(true); } } }));
    const words = () => (p.reward === 'own' ? own.value : t(L.rewardBy[p.reward].label));
    function drawReward() {
      chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.reward === p.reward)));
      own.classList.toggle('on', p.reward === 'own');
      if (m.letters && !goalSet) goalTo(lettersOf(m, words()) || range()[1]);
    }
    own.addEventListener('input', () => { p.reward = own.value.trim() ? 'own' : p.reward === 'own' ? L.REWARDS[0].key : p.reward; drawReward(); live(true); });
    own.addEventListener('click', () => { if (own.value.trim() && p.reward !== 'own') { p.reward = 'own'; drawReward(); live(true); } });
    own.addEventListener('keydown', e => { if (e.key === 'Enter') own.blur(); });

    // The mode's own options.
    const toggle = (label, on, key, set) => { const b = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-label': label, 'aria-checked': String(on), 'data-opt': key }); b.addEventListener('click', () => { on = !on; b.setAttribute('aria-checked', String(on)); set(on); }); return b; };
    const option = o => {
      const label = t(o.label), hint = o.hint ? t(o.hint) : '';
      if (o.text) {
        const i = h('input', { class: 'tx', type: 'text', maxlength: String(o.text), autocomplete: 'off', placeholder: o.ghost ? t(o.ghost) : '', 'aria-label': label, 'data-opt': o.key });
        i.value = p.words[o.key] || '';
        i.addEventListener('input', () => { p.words[o.key] = i.value; live(false); });
        i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); });
        const row = line(label, hint, i);
        row.classList.add('typed');
        return row;
      }
      if (!o.values) return line(label, hint, toggle(label, p.opts[o.key], o.key, on => { p.opts[o.key] = on; live(false); }));
      const name = v => (o.values[v] ? t(o.values[v]) : v);
      const set = v => { const was = range(); p.opts[o.key] = v; const r = range(); if (r !== was) { goalSet = true; goalTo(r[1]); } drawGoal(); live(false); };
      if (o.pick || Object.keys(o.values).length > 7) {
        const s = h('select', { class: 'sl', 'aria-label': label, 'data-opt': o.key }, Object.keys(o.values).map(v => h('option', { value: v, text: name(v) })));
        s.value = p.opts[o.key];
        s.addEventListener('change', () => set(s.value));
        return line(label, hint, s);
      }
      const list = Object.keys(o.values).map(v => h('button', { type: 'button', 'data-opt': o.key, 'data-value': v, 'aria-pressed': String(p.opts[o.key] === v), text: name(v) }));
      list.forEach(b => b.addEventListener('click', () => { set(b.dataset.value); list.forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
      return field(label, hint, h('div', { class: 'sg', role: 'group', 'aria-label': label }, list));
    };

    // What a mode keeps between rounds, such as a shelf of pets, goes only when the teacher says so here.
    let empty = false;
    const own2 = m.opts.map(option).concat(m.keeps && host.keeps(m.key) ? line(t(m.keeps), '', toggle(t(m.keeps), false, 'keeps', on => { empty = on; })) : []);
    const form = h('div', { class: 'sb' }, h('div', { class: 'fr goal' }, h('span', { class: 'fl', text: t('goal') }), quick, h('div', { class: 'stp' }, less, input, plus)),
      field(t('reward'), '', h('div', { class: 'rw', role: 'group', 'aria-label': t('reward') }, chips), own), own2);
    // (Its options can be out of sight under the rest: a button goes to them, and back.)
    const jump = own2.length ? h('button', { class: 'go op', type: 'button', text: t('options'), on: { click: () => { const end = form.scrollHeight - form.clientHeight; slide(form, { top: form.scrollTop > Math.min(end, own2[0].offsetTop - form.offsetTop) - 24 ? 0 : own2[0].offsetTop - form.offsetTop - 8 }); } } }) : null;
    const start = h('button', { class: 'go start', type: 'button', text: t('b21.start'), on: { click: () => { typed(); p.words.reward = own.value; host.begin(p, now ? 'going' : 'pick', empty); } } });
    leave = now ? host.close : () => pick(true);
    put('settings', h('div', { class: 'lv' },
      h('div', { class: 'lvf' }, pic(m), h('div', { class: 'lvh' }, now ? button('ib', 'x', t('close'), host.close) : button('ib', 'back', t('goBack'), () => pick(true)), h('h1', { tabindex: '-1', text: t(m.name) }), dice ? surprise(t('another'), t('another'), () => lucky(m)) : null)),
      h('div', { class: 'lvr' }, form, h('div', { class: 'ft' }, jump, start))));
    drawGoal(); drawReward(); more(); live(false, 60);
  }

  self.CARROTS_SCREENS = {
    open(which) { const p = host.play(); at = null; if (which === 'settings' && p) settings(L.byKey[p.mode], p); else pick(); },
    close() { leave = () => {}; drop(); want = null; scr = ''; at = null; view.replaceChildren(); }
  };
})();
