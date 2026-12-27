/*
 * Sticker book.
 * A sticker album lies open on a desk. Each spot on the page shows the faded shape of the sticker that goes there,
 * and its number, so kids can guess what comes next. Each tap, a sticker peels off with a thwip, flies in, and
 * slaps onto its spot with a shine. Every sticker already on the page turns its googly eyes to look at the new one.
 * The last spot of the book is a gold star with a "?". One step before the goal it glints, and "Last one!" shows.
 * The goal: the shiny sticker spins in, a rainbow foil shimmer runs over every sticker, and the page pops up like
 * a pop-up book. The page lies back, the stickers stand up on it, and a sky shows behind them with the banner.
 * The stickers do a stadium wave, and confetti falls. Tap again at the goal and they wave again.
 * The judges' worry, 30 small stickers: a page holds 10 stickers at most (6 or 8 in the menu). Longer goals fill
 * more pages. A full page gets a gold star stamp, and the next tap flips to a fresh page. Tabs on the album's
 * edge show the pages, so a goal of 30 is three pages of 10 big stickers.
 * The judges' worry, a quiet ending: the full page now pops up, waves, and cheers.
 */
Carrots.mode({
  key: 'sticker-book',
  again: 'stickerBook.again',
  css: `
    /* ---- Sticker book ---- */
    :root {
      --desk-1: #f8f0e3; --desk-2: #e5d4b8; --cover: #2a9d8f; --cover-2: #1d776d; --stitch: rgba(255, 255, 255, .5);
      --paper: #fffdf6; --dot: #ebe1ca; --sil: #eee3cb; --sil-next: #e0cfac; --sil-num: #9c8862; --sil-num-next: #5f4c2a;
      --gold-sil: #fff1c0; --gold-line: #d29b1c; --gold-num: #a87500;
      --count: #56442c; --say-bg: #ffcf3f; --say-fg: #3d2c00; --impact: #7a6440;
      --sky-1: #9fd8ff; --sky-2: #fff3dc; --cloud: #ffffff; --ring-1: #f6f8fa; --ring-2: #8a94a1; --hole: #4a3f33;
      --tab-done: #ffc53d; --tab-cur: #fffdf6; --tab-next: #cbbb98; --tab-edge: rgba(60, 40, 10, .25);
      --ribbon-1: #ff6e61; --ribbon-2: #df4437; --ribbon-fg: #ffffff;
    }
    :root[data-dark="1"] {
      --desk-1: #282b36; --desk-2: #15161c; --cover: #1c6f67; --cover-2: #114a44; --stitch: rgba(255, 255, 255, .3);
      --paper: #2d313e; --dot: #393e4f; --sil: #393e51; --sil-next: #4b5270; --sil-num: #8d94ab; --sil-num-next: #d3d8e8;
      --gold-sil: #4d4226; --gold-line: #d9ae3e; --gold-num: #f2cc60;
      --count: #f3e8d2; --say-bg: #ffcf3f; --say-fg: #3d2c00; --impact: #eadcc0;
      --sky-1: #172051; --sky-2: #4d3774; --cloud: #c9d2f0; --ring-1: #e6eaf0; --ring-2: #7b8593; --hole: #0c0d12;
      --tab-done: #e9b434; --tab-cur: #4a5064; --tab-next: #2c303c; --tab-edge: rgba(0, 0, 0, .45);
      --ribbon-1: #ff6e61; --ribbon-2: #d23f33; --ribbon-fg: #ffffff;
    }
    #win { background: radial-gradient(120% 100% at 50% 30%, var(--desk-1), var(--desk-2)); }
    #defs { position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none; }
    #stage { position: absolute; inset: 0; perspective-origin: 50% 0%; }
    #tabs { position: absolute; inset: 0; pointer-events: none; }
    .tab {
      position: absolute; box-sizing: border-box; border-radius: 0 7px 7px 0; background: var(--tab-next);
      box-shadow: 0 1px 3px var(--tab-edge), inset 0 0 0 1px var(--tab-edge);
    }
    .tab.cur { background: var(--tab-cur); }
    .tab.done { background: var(--tab-done); }
    .tab svg { position: absolute; right: 10%; top: 50%; width: 58%; height: auto; transform: translateY(-50%); }
    #cover {
      position: absolute; border-radius: var(--cr, 10px); background: linear-gradient(160deg, var(--cover), var(--cover-2));
      box-shadow: 0 8px 22px rgba(50, 30, 5, .28), 0 1px 0 rgba(255, 255, 255, .25) inset;
    }
    #cover::after {
      content: ""; position: absolute; inset: var(--st, 4px); border: 2px dashed var(--stitch);
      border-radius: calc(var(--cr, 10px) * .7); pointer-events: none;
    }
    #backdrop { position: absolute; overflow: hidden; border-radius: 4px; background: linear-gradient(var(--sky-1), var(--sky-2)); }
    #backdrop svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .page {
      position: absolute; box-sizing: border-box; transform-origin: 50% 100%; border-radius: 4px 4px 6px 6px;
      background: radial-gradient(circle, var(--dot) 0 1.4px, transparent 1.9px) 0 0 / var(--dg, 16px) var(--dg, 16px), var(--paper);
      box-shadow: 0 1px 0 rgba(0, 0, 0, .06), 0 2px 7px rgba(40, 25, 5, .2); backface-visibility: hidden;
    }
    .page.p3d, .page.p3d .slot { transform-style: preserve-3d; }
    .rings { position: absolute; left: 0; width: 100%; overflow: visible; pointer-events: none; }
    .slot { position: absolute; }
    .slot svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .sil, .stk { position: absolute; inset: 4%; }
    .slot.shiny .stk { inset: -3%; }
    .stk { transform-origin: 50% 90%; visibility: hidden; }
    .slot.on .stk { visibility: visible; }
    .slot.on .sil { visibility: hidden; }
    .bob { position: absolute; inset: 0; transform-origin: 50% 90%; }
    .sil text { fill: var(--sil-num); }
    .slot.next .sil text { fill: var(--sil-num-next); }
    .slot.shiny .sil text { fill: var(--gold-num); }
    .shadow {
      position: absolute; left: 16%; right: 16%; bottom: 3%; height: 13%; border-radius: 50%; opacity: 0;
      background: radial-gradient(closest-side, rgba(40, 25, 5, .4), rgba(40, 25, 5, 0));
    }
    .popped .slot.on .shadow { opacity: 1; }
    .glints { position: absolute; inset: 0; pointer-events: none; display: none; }
    .slot.shiny.next .glints { display: block; }
    .slot .glint { position: absolute; width: 27%; height: 27%; animation: tw 1.9s ease-in-out infinite; }
    .glint.g1 { left: -6%; top: 2%; } .glint.g2 { right: -8%; top: 18%; animation-delay: .6s; } .glint.g3 { left: 30%; bottom: -10%; animation-delay: 1.2s; }
    @keyframes tw { 0%, 100% { transform: scale(.35) rotate(0deg); opacity: .25; } 50% { transform: scale(1) rotate(45deg); opacity: 1; } }
    .stamp { position: absolute; pointer-events: none; }
    .stamp[hidden] { display: none; }
    .stamp svg { width: 100%; height: 100%; display: block; overflow: visible; }
    .eye { transform-box: fill-box; transform-origin: center; }
    .pup { transition: transform .28s cubic-bezier(.3, .7, .4, 1); }
    .wm * { fill: #fff; stroke: #fff; opacity: 1; }
    .wm [fill="none"] { fill: none; }
    body.rm .slot .glint { animation: none; opacity: .95; transform: none; }
    body.rm .pup { transition: none; }
    #fx { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 20; }
    #banner {
      position: absolute; z-index: 18; box-sizing: border-box; pointer-events: none; color: var(--ribbon-fg);
      background: linear-gradient(var(--ribbon-1), var(--ribbon-2));
      clip-path: polygon(0 0, 100% 0, calc(100% - var(--nb, 12px)) 50%, 100% 100%, 0 100%, var(--nb, 12px) 50%);
      filter: drop-shadow(0 3px 4px rgba(60, 10, 5, .3));
    }
    #banner[hidden] { display: none; }
    #bannerText {
      box-sizing: border-box; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
      text-align: center; font-weight: 850; line-height: 1.04; overflow: hidden; letter-spacing: -.01em;
      text-shadow: 0 2px 0 rgba(120, 20, 10, .35);
    }
    #row {
      position: absolute; left: 0; right: 0; bottom: 0; z-index: 25; display: flex; align-items: center; justify-content: center;
      pointer-events: none;
    }
    #count { color: var(--count); font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; line-height: 1.15; overflow: hidden; }
    #say {
      white-space: nowrap; font-weight: 850; line-height: 1.2; overflow: hidden; padding: .06em .55em; border-radius: 999px;
      background: var(--say-bg); color: var(--say-fg); box-shadow: 0 2px 6px rgba(120, 80, 0, .25);
    }
    #count[hidden], #say[hidden] { display: none; }
  `,
  html: `
    <svg id="defs" aria-hidden="true">
      <defs>
        <filter id="die" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3.4" result="d0"/>
          <feGaussianBlur in="d0" stdDeviation="1.2" result="d1"/>
          <feComponentTransfer in="d1" result="d"><feFuncA type="table" tableValues="0 0 1 1"/></feComponentTransfer>
          <feGaussianBlur in="d" stdDeviation="1.8" result="b"/>
          <feOffset in="b" dx="1" dy="2.4" result="o"/>
          <feFlood flood-color="#3a2810" flood-opacity=".32"/>
          <feComposite in2="o" operator="in" result="sh"/>
          <feFlood flood-color="#ffffff"/>
          <feComposite in2="d" operator="in" result="w"/>
          <feMerge><feMergeNode in="sh"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="silF" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3.4" result="d0"/>
          <feGaussianBlur in="d0" stdDeviation="1.2" result="d1"/>
          <feComponentTransfer in="d1" result="d"><feFuncA type="table" tableValues="0 0 1 1"/></feComponentTransfer>
          <feFlood style="flood-color: var(--sil)"/>
          <feComposite in2="d" operator="in"/>
        </filter>
        <filter id="silN" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3.4" result="d0"/>
          <feGaussianBlur in="d0" stdDeviation="1.2" result="d1"/>
          <feComponentTransfer in="d1" result="d"><feFuncA type="table" tableValues="0 0 1 1"/></feComponentTransfer>
          <feFlood style="flood-color: var(--sil-next)"/>
          <feComposite in2="d" operator="in"/>
        </filter>
        <linearGradient id="shineG" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="foilG" x1="0" x2="1"><stop offset="0" stop-color="#ff8ad8" stop-opacity="0"/><stop offset=".2" stop-color="#ff8ad8" stop-opacity=".75"/><stop offset=".4" stop-color="#8ad2ff" stop-opacity=".75"/><stop offset=".6" stop-color="#9dff8a" stop-opacity=".75"/><stop offset=".8" stop-color="#fff07a" stop-opacity=".75"/><stop offset="1" stop-color="#fff07a" stop-opacity="0"/></linearGradient>
        <linearGradient id="holoG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffbfe9"/><stop offset=".28" stop-color="#b9dfff"/><stop offset=".52" stop-color="#c4ffcb"/><stop offset=".76" stop-color="#fff0a0"/><stop offset="1" stop-color="#ffbfe9"/></linearGradient>
        <linearGradient id="ringG" x1="0" x2="1"><stop offset="0" style="stop-color: var(--ring-2)"/><stop offset=".45" style="stop-color: var(--ring-1)"/><stop offset="1" style="stop-color: var(--ring-2)"/></linearGradient>
      </defs>
    </svg>
    <div id="stage">
      <div id="tabs"></div>
      <div id="cover"><div id="backdrop"></div></div>
    </div>
    <svg id="fx" aria-hidden="true"></svg>
    <div id="banner" hidden><div id="bannerText"></div></div>
    <div id="row"><span id="count"></span><span id="say" hidden></span></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: sv, clamp } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), stage = $('stage'), coverEl = $('cover'), backdrop = $('backdrop'), tabsEl = $('tabs'), fx = $('fx');
    const banner = $('banner'), bannerText = $('bannerText'), row = $('row'), countEl = $('count'), sayEl = $('say');

    // ---- The stickers. Each is drawn around (0, 0) in a 100 × 100 box. Googly eyes have a .pup that can look around. ----
    const INK = '#2b2235';
    const f1 = v => Math.round(v * 10) / 10;
    const starPts = (R, r, cx = 0, cy = 0, n = 5) => { const a = []; for (let i = 0; i < n * 2; i++) { const g = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; a.push(f1(cx + Math.cos(g) * q) + ',' + f1(cy + Math.sin(g) * q)); } return a.join(' '); };
    const eye = (x, y, r = 7) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${f1(Math.max(1.4, r * .22))}"/><g class="pup" data-m="${f1(r * .36)}"><circle cx="${x}" cy="${y}" r="${f1(r * .56)}" fill="${INK}"/><circle cx="${f1(x + r * .2)}" cy="${f1(y - r * .22)}" r="${f1(r * .19)}" fill="#fff"/></g></g>`;
    const eyes = (dx, y, r, cx = 0) => eye(cx - dx, y, r) + eye(cx + dx, y, r);
    const smile = (x, y, w, sw = 2.6) => `<path d="M${x},${y} q${w},${f1(w * .95)} ${2 * w},0" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const grin = (x, y, w) => `<path d="M${x - w},${y} q${w},${f1(w * 1.5)} ${2 * w},0z" fill="${INK}"/><ellipse cx="${x}" cy="${f1(y + w * .52)}" rx="${f1(w * .42)}" ry="${f1(w * .2)}" fill="#ff7a8a"/>`;
    const blush = (dx, y, r = 4.6) => `<ellipse cx="${-dx}" cy="${y}" rx="${r}" ry="${f1(r * .62)}" fill="#ff7aa2" opacity=".55"/><ellipse cx="${dx}" cy="${y}" rx="${r}" ry="${f1(r * .62)}" fill="#ff7aa2" opacity=".55"/>`;
    const mirror = svg => svg + `<g transform="scale(-1 1)">${svg}</g>`;
    const ART = {
      star: () => `<polygon points="${starPts(38, 18, 0, 5)}" fill="#ffd23f" stroke="#ffd23f" stroke-width="10" stroke-linejoin="round"/><polygon points="${starPts(24, 11, -5, -1)}" fill="#fff6b8" opacity=".5"/>` +
        eyes(9.5, 4, 6.5) + smile(-6, 15, 6) + blush(15, 13, 4),
      heart: () => `<path d="M0,40 C-30,22 -44,4 -42,-14 C-40,-34 -14,-40 0,-22 C14,-40 40,-34 42,-14 C44,4 30,22 0,40Z" fill="#ff5d8f"/><ellipse cx="-24" cy="-20" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-35 -24 -20)"/>` +
        eyes(12, -4, 6.5) + smile(-6, 9, 6) + blush(23, 7),
      rainbow: () => {
        const c = ['#ff5a5f', '#ffa53a', '#ffe14d', '#5fd16f', '#4aa8ff'];
        let o = '';
        [38, 31, 24, 17, 10].forEach((r, i) => { o += `<path d="M${-r},10 A${r},${r} 0 0 1 ${r},10" fill="none" stroke="${c[i]}" stroke-width="7.4"/>`; });
        const blobs = x => `<circle cx="${x - 9}" cy="17" r="8"/><circle cx="${x + 1}" cy="11" r="10"/><circle cx="${x + 10}" cy="17" r="7.5"/><rect x="${x - 17}" y="15" width="34" height="10" rx="5"/>`;
        const cloud = x => `<g fill="#c9d3ea" stroke="#c9d3ea" stroke-width="4">${blobs(x)}</g><g fill="#f6f8ff">${blobs(x)}</g>`;
        return `<g transform="translate(0 4)">${o}${cloud(-28)}${cloud(28)}${eye(-32, 16, 4.6)}${eye(-22, 16, 4.6)}${eye(24, 16, 4.6)}${eye(34, 16, 4.6)}</g>`;
      },
      cat: () => mirror(`<path d="M-34,-8 L-31,-40 L-9,-27Z" fill="#ff9f43" stroke="#ff9f43" stroke-width="4" stroke-linejoin="round"/><path d="M-29,-14 L-27.5,-33 L-15,-26Z" fill="#ffc2d1"/>`) +
        `<ellipse cx="0" cy="6" rx="38" ry="32" fill="#ffa94d"/><path d="M-6,-24 L-4,-15 M0,-26 L0,-15 M6,-24 L4,-15" stroke="#e8822a" stroke-width="3.5" stroke-linecap="round"/>` +
        `<ellipse cx="-8" cy="18" rx="10" ry="8" fill="#fff4e6"/><ellipse cx="8" cy="18" rx="10" ry="8" fill="#fff4e6"/>` +
        `<path d="M-4.5,11 L4.5,11 L0,16Z" fill="#ff7a9a"/><path d="M0,16 q-4,6 -8,3 M0,16 q4,6 8,3" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
        mirror(`<path d="M-20,16 L-41,11 M-20,21 L-41,23" stroke="#8a5a34" stroke-width="1.8" stroke-linecap="round"/>`) + eyes(14, -2, 7.5) + blush(27, 9),
      dino: () => `<path d="M-30,-16 L-35,-32 L-18,-27Z M-14,-30 L-12,-44 L0,-34Z M6,-33 L16,-44 L18,-28Z M23,-23 L38,-31 L31,-13Z" fill="#ff8a5c" stroke="#ff8a5c" stroke-width="3" stroke-linejoin="round"/>` +
        mirror(`<ellipse cx="-19" cy="38" rx="10" ry="5.5" fill="#43a653"/>`) +
        `<ellipse cx="0" cy="3" rx="38" ry="37" fill="#5cc46b"/><ellipse cx="0" cy="22" rx="22" ry="16" fill="#c9f2b0"/>` +
        `<circle cx="-27" cy="-6" r="3" fill="#43a653"/><circle cx="-31" cy="4" r="2.2" fill="#43a653"/><circle cx="29" cy="-4" r="2.6" fill="#43a653"/>` +
        eyes(14, -10, 7.5) + grin(0, 6, 10) + `<path d="M3,6 L5.5,12 L8,6Z" fill="#fff"/>`,
      planet: () => `<ellipse cx="0" cy="2" rx="45" ry="12" fill="none" stroke="#ffcf5a" stroke-width="6" transform="rotate(-16 0 2)"/>` +
        `<circle cx="0" cy="2" r="28" fill="#a77bff"/><circle cx="-14" cy="-14" r="5" fill="#9467f0"/><circle cx="17" cy="-12" r="3" fill="#9467f0"/><circle cx="-19" cy="14" r="2.6" fill="#9467f0"/>` +
        `<path d="M-45,2 A45,12 0 0 0 45,2" fill="none" stroke="#ffcf5a" stroke-width="6" transform="rotate(-16 0 2)"/>` +
        eyes(10, -6, 6.5) + smile(-6, 3, 6) + blush(18, 3),
      rocket: () => `<g transform="rotate(18)"><path d="M-10,24 Q0,52 10,24Z" fill="#ffb03a"/><path d="M-5,24 Q0,40 5,24Z" fill="#ffe14d"/>` +
        mirror(`<path d="M-15,4 L-29,26 L-14,22Z" fill="#ff5a5f" stroke="#ff5a5f" stroke-width="3" stroke-linejoin="round"/>`) +
        `<path d="M0,-42 C17,-30 19,-6 16,24 L-16,24 C-19,-6 -17,-30 0,-42Z" fill="#f2f5fb" stroke="#c4cde0" stroke-width="2"/>` +
        `<path d="M0,-42 C7,-37 11,-30 13,-23 L-13,-23 C-11,-30 -7,-37 0,-42Z" fill="#ff5a5f"/>` +
        `<circle cx="0" cy="-5" r="11" fill="#bfe8ff" stroke="#3a8fd0" stroke-width="3"/>` + eye(0, -5, 7.5) + smile(-5, 12, 5) + `</g>`,
      pizza: () => `<path d="M-35,-24 L35,-24 L0,42Z" fill="#ffd36b" stroke="#f2b84a" stroke-width="3" stroke-linejoin="round"/>` +
        `<path d="M-40,-27 Q0,-43 40,-27 Q42,-19 36,-17 Q0,-31 -36,-17 Q-42,-19 -40,-27Z" fill="#e0954a"/>` +
        `<circle cx="-22" cy="-10" r="5" fill="#e8503a"/><circle cx="22" cy="-10" r="5" fill="#e8503a"/><circle cx="0" cy="25" r="4.5" fill="#e8503a"/>` +
        eyes(8, -6, 5.5) + smile(-5, 6, 5),
      ice: () => `<path d="M-17,8 L17,8 L0,46Z" fill="#e8b06a" stroke="#d99a52" stroke-width="2" stroke-linejoin="round"/><path d="M-12,18 H12 M-7,29 H7" stroke="#c98a45" stroke-width="2.2"/>` +
        `<circle cx="0" cy="-26" r="14" fill="#9be7cf"/><path d="M4,-40 q2,-5 6,-6" stroke="#4a7a3a" stroke-width="2" fill="none"/><circle cx="4" cy="-40" r="5" fill="#ff4d5e"/>` +
        `<circle cx="0" cy="-4" r="21" fill="#ff9ec4"/><path d="M-21,0 Q-19,13 -12,9 Q-7,16 -1,10 Q5,17 9,10 Q15,14 21,0Z" fill="#ff9ec4"/>` +
        eyes(8, -7, 5.5) + smile(-5, 3, 5) + blush(14, 2, 4),
      sun: () => {
        let r = '';
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = .2; r += `<polygon points="${f1(Math.cos(a - b) * 28)},${f1(Math.sin(a - b) * 28)} ${f1(Math.cos(a) * 42)},${f1(Math.sin(a) * 42)} ${f1(Math.cos(a + b) * 28)},${f1(Math.sin(a + b) * 28)}" fill="#ffb627" stroke="#ffb627" stroke-width="3" stroke-linejoin="round"/>`; }
        return r + `<circle r="28" fill="#ffd23f"/><path d="M-23,-8 h18 v5 a9,9 0 0 1 -18,0Z M5,-8 h18 v5 a9,9 0 0 1 -18,0Z" fill="${INK}"/><path d="M-5,-6 h10" stroke="${INK}" stroke-width="3"/>` +
          `<path d="M-19,-5 h6 M9,-5 h6" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>` + smile(-8, 10, 8, 3) + blush(19, 9);
      },
      ghost: () => `<path d="M-27,38 L-27,-6 C-27,-44 27,-44 27,-6 L27,38 L18,30 L9,38 L0,30 L-9,38 L-18,30Z" fill="#f5f1ff" stroke="#c4b6ef" stroke-width="2.5" stroke-linejoin="round"/>` +
        eyes(10, -9, 7.5) + `<ellipse cx="0" cy="11" rx="5" ry="6.5" fill="${INK}"/>` + blush(18, 4),
      robot: () => `<g transform="translate(0 7)"><path d="M0,-28 V-38" stroke="#7d8a99" stroke-width="3.5"/><circle cx="0" cy="-41" r="5" fill="#ff5a5f"/>` +
        mirror(`<rect x="-38" y="-8" width="9" height="18" rx="3" fill="#8e9bab"/>`) +
        `<rect x="-31" y="-28" width="62" height="56" rx="12" fill="#c2cdd9"/><rect x="-24" y="-20" width="48" height="33" rx="8" fill="#26323f"/>` +
        eye(-11, -5, 7.5) + eye(11, -5, 7.5) + `<path d="M-8,8 h16" stroke="#6ff3ff" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="-23" cy="21" r="2.5" fill="#8e9bab"/><circle cx="23" cy="21" r="2.5" fill="#8e9bab"/></g>`,
      frog: () => `<circle cx="-18" cy="-15" r="14" fill="#6dd36a"/><circle cx="18" cy="-15" r="14" fill="#6dd36a"/>` +
        `<ellipse cx="0" cy="10" rx="40" ry="27" fill="#6dd36a"/><ellipse cx="0" cy="23" rx="24" ry="11" fill="#b8f0a0"/>` +
        eye(-18, -15, 9) + eye(18, -15, 9) + `<path d="M-22,6 q22,17 44,0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` + blush(30, 9),
      avocado: () => `<path d="M0,-42 C17,-42 29,-16 31,8 C34,32 18,44 0,44 C-18,44 -34,32 -31,8 C-29,-16 -17,-42 0,-42Z" fill="#4f9a3a"/>` +
        `<path d="M0,-35 C13,-35 23,-14 25,7 C27,26 14,37 0,37 C-14,37 -27,26 -25,7 C-23,-14 -13,-35 0,-35Z" fill="#d7f08c"/>` +
        `<circle cx="0" cy="19" r="12.5" fill="#a86b3c"/><circle cx="-4" cy="15" r="3.5" fill="#c99060"/>` +
        eyes(9, -9, 5.5) + smile(-5, -1, 5) + blush(15, -2, 3.6),
      donut: () => {
        let d = '';
        for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 32 + Math.sin(a * 9) * 2.6; d += (i ? 'L' : 'M') + f1(Math.cos(a) * r) + ',' + f1(Math.sin(a) * r - 1); }
        const spr = [[-27, -5, 30, '#4aa8ff'], [23, -25, -40, '#ffe14d'], [27, 8, 60, '#5fd16f'], [-24, 16, -20, '#ffffff'], [-9, 26, 80, '#ffe14d'], [14, 24, 10, '#4aa8ff'], [0, -27, 0, '#5fd16f']]
          .map(([x, y, a, c]) => `<rect x="${x - 4}" y="${y - 1.6}" width="8" height="3.2" rx="1.6" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('');
        return `<circle r="39" fill="#e3a35a"/><path d="${d}Z" fill="#ff7eb6"/>${spr}<circle cx="0" cy="7" r="10" fill="#6b2f22"/><circle cx="0" cy="8" r="6" fill="#4a1d14"/>` + eyes(13, -13, 6);
      },
      whale: () => `<g transform="translate(0 4)"><path d="M-30,4 L-45,-14 L-38,3 L-46,14Z" fill="#3b95e8" stroke="#3b95e8" stroke-width="5" stroke-linejoin="round"/>` +
        `<path d="M-34,8 C-34,-18 -6,-28 14,-24 C34,-20 44,-4 42,10 C40,26 18,32 -4,30 C-22,28 -34,22 -34,8Z" fill="#4aa8ff"/>` +
        `<path d="M-24,20 C-8,29 22,29 39,17 C34,27 18,32 -4,30 C-14,29 -20,26 -24,20Z" fill="#c7e7ff"/>` +
        `<path d="M2,-26 q-2,-9 -11,-13 M2,-26 q2,-9 11,-13 M2,-26 v-14" stroke="#7cc8ff" stroke-width="3.5" stroke-linecap="round" fill="none"/>` +
        eye(18, -5, 7.5) + `<path d="M27,11 q5,4 10,0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="31" cy="4" rx="4" ry="2.6" fill="#ff7aa2" opacity=".55"/></g>`,
      toast: () => `<path d="M-32,-8 C-44,-24 -36,-42 -16,-40 C-8,-46 8,-46 16,-40 C36,-42 44,-24 32,-8 L30,36 Q0,42 -30,36Z" fill="#d9944d"/>` +
        `<path d="M-25,-6 C-34,-20 -28,-34 -14,-33 C-6,-38 6,-38 14,-33 C28,-34 34,-20 25,-6 L24,30 Q0,35 -24,30Z" fill="#ffdc96"/>` +
        `<rect x="7" y="-29" width="16" height="11" rx="3" fill="#fff3a0" stroke="#efd65a" stroke-width="1.5" transform="rotate(12 15 -23)"/>` +
        eyes(10, 2, 6.5) + grin(0, 13, 7) + blush(18, 12),
      pickle: () => `<g transform="rotate(-24)"><ellipse cx="0" cy="0" rx="21" ry="42" fill="#7cc142"/><ellipse cx="-9" cy="-16" rx="4" ry="12" fill="#b6e27e" opacity=".7"/>` +
        `<g fill="#5e9e2e"><circle cx="12" cy="-26" r="2.4"/><circle cx="-13" cy="8" r="2.4"/><circle cx="13" cy="20" r="2.4"/><circle cx="-6" cy="30" r="2.2"/><circle cx="6" cy="-34" r="2"/></g></g>` +
        eyes(8.5, -6, 6.5) + smile(-5, 7, 5),
      sock: () => `<g transform="translate(-6 0)"><path d="M-18,-40 L14,-40 L14,6 C14,12 20,16 28,18 C42,22 42,42 26,42 L-6,42 C-22,42 -22,28 -18,18Z" fill="#fdfdff" stroke="#cfd5e2" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M-18,-33 H14 M-18,-24 H14" stroke="#ff5a5f" stroke-width="5"/><path d="M28,18 C42,22 42,42 26,42 L21,42 C30,36 31,24 21,17Z" fill="#4aa8ff"/>` +
        eye(-9, -8, 6.5) + eye(5, -10, 5.2) + smile(-7, 5, 5) + `</g>`,
      mushroom: () => `<g transform="translate(0 -5)"><path d="M-13,2 L-15,34 Q0,40 15,34 L13,2Z" fill="#fff1dc" stroke="#e3cda8" stroke-width="2"/>` +
        `<path d="M-41,6 C-41,-36 41,-36 41,6 Q0,15 -41,6Z" fill="#ff5a5f"/>` +
        `<g fill="#fff"><circle cx="-28" cy="-8" r="5.5"/><circle cx="27" cy="-13" r="5"/><circle cx="1" cy="-23" r="4"/><circle cx="33" cy="2" r="2.8"/><circle cx="-14" cy="-21" r="2.8"/></g>` +
        eyes(10, -5, 6) + smile(-5, 3, 5) + `</g>`,
      octo: () => `<g transform="translate(0 -3)"><g fill="none" stroke="#b07cf0" stroke-width="9" stroke-linecap="round"><path d="M-26,12 C-38,24 -26,34 -38,42"/><path d="M-10,16 C-14,30 -4,34 -12,44"/><path d="M10,16 C14,30 4,34 12,44"/><path d="M26,12 C38,24 26,34 38,42"/></g>` +
        `<path d="M-34,16 C-40,-30 -16,-42 0,-42 C16,-42 40,-30 34,16 C20,24 -20,24 -34,16Z" fill="#b07cf0"/>` +
        `<circle cx="-17" cy="-28" r="4" fill="#c9a0ff"/><circle cx="19" cy="-24" r="3" fill="#c9a0ff"/>` +
        eyes(12, -8, 7) + smile(-6, 6, 6) + blush(23, 4) + `</g>`
    };
    // The last sticker of the book: a shiny star made of foil.
    const SHINY = () => `<polygon points="${starPts(39, 19, 0, 4)}" fill="url(#holoG)" stroke="url(#holoG)" stroke-width="9" stroke-linejoin="round"/>` +
      `<polygon points="${starPts(39, 19, 0, 4)}" fill="none" stroke="#f2b82a" stroke-width="2.6" stroke-linejoin="round"/>` +
      `<path d="M-21,-14 l2,-6 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2Z M23,13 l1.5,-4 l1.5,4 l4,1.5 l-4,1.5 l-1.5,4 l-1.5,-4 l-4,-1.5Z" fill="#fff"/>` +
      eyes(10, 3, 7) + grin(0, 14, 7) + blush(19, 12, 4);
    const KINDS = Object.keys(ART);

    let uid = 0;
    function stickerSvg(id) {
      const art = id === 'shiny' ? SHINY() : ART[id](), u = ++uid;
      return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><mask id="mk${u}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><g class="wm">${art}</g></mask></defs>` +
        `<g filter="url(#die)">${art}</g><g mask="url(#mk${u})"><g class="shine"><rect x="-128" y="-60" width="40" height="120" fill="url(#shineG)" transform="skewX(-16)"/></g>` +
        `<g class="foil"><rect x="-200" y="-60" width="110" height="120" fill="url(#foilG)"/></g></g></svg>`;
    }
    function silSvg(id, k) {
      const num = `<text x="0" y="3" text-anchor="middle" dominant-baseline="central" font-size="${k > 9 ? 30 : 34}" font-weight="800" style="font-family: var(--font)">`;
      if (id === 'shiny') return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${starPts(39, 19, 0, 4)}" fill="var(--gold-sil)" stroke="var(--gold-line)" stroke-width="3.2" stroke-dasharray="7 5" stroke-linejoin="round"/>${num}?</text></svg>`;
      return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g filter="url(#silF)">${ART[id]()}</g>${num}${k}</text></svg>`;
    }
    const GLINT = `<svg viewBox="-10 -10 20 20" class="glint"><path d="M0,-10 Q1.4,-1.4 10,0 Q1.4,1.4 0,10 Q-1.4,1.4 -10,0 Q-1.4,-1.4 0,-10Z" fill="#ffd23f" stroke="#fff" stroke-width="1"/></svg>`;
    const STAMP = (() => {
      const a = [];
      for (let i = 0; i < 40; i++) { const g = i / 40 * Math.PI * 2, r = i % 2 ? 41 : 47; a.push(f1(Math.cos(g) * r) + ',' + f1(Math.sin(g) * r)); }
      return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${a.join(' ')}" fill="#ffc53d" stroke="#d99510" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<circle r="32" fill="#ffd95e" stroke="#d99510" stroke-width="2" stroke-dasharray="4 3"/><polygon points="${starPts(23, 10, 0, 2)}" fill="#fff" stroke="#d99510" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    })();

    // ---- State ----
    let G = null, pg = null, popped = false, theta = 0;
    const per = +C.opt('per');
    const anims = new Set();
    let temps = [], timers = [], glanceT = 0, standAt = 0;
    const pages = () => Math.max(1, Math.ceil(S.goal / per));
    function sizes() { const P = pages(), b = Math.floor(S.goal / P), x = S.goal % P; return Array.from({ length: P }, (_, i) => b + (i < x ? 1 : 0)); }
    function starts() { const out = []; let a = 0; sizes().forEach(n => { out.push(a); a += n; }); return out; }
    function pageOf(k) { if (k <= 0) return 0; const z = sizes(); let a = 0; for (let i = 0; i < z.length; i++) { a += z[i]; if (k <= a) return i; } return z.length - 1; }
    // The same stickers on every device: they come from the book's own number, and the page.
    function pick(p, n) {
      const r = C.rng(C.seed(p + 1)), pool = KINDS.slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      return pool.slice(0, n);
    }
    function anim(el, kf, opt) {
      const a = el.animate(kf, opt);
      anims.add(a);
      a.finished.then(() => anims.delete(a), () => anims.delete(a));
      return a;
    }
    const later = (fn, ms) => { const g = C.gen(); timers.push(setTimeout(() => { if (g === C.gen()) fn(); }, ms)); };
    const box = (el, b) => Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    const onSlots = () => pg ? pg.slots.filter(s => s.el.classList.contains('on')) : [];

    // ---- Sounds: paper, a slap, bells ----
    const snd = C.snd;
    const peel = () => snd.noise({ type: 'bandpass', freq: 3400, freq2: 900, q: 1.3, dur: .15, vol: .05 });
    const slap = (k = 1) => { snd.tone({ f: 200 * k, f2: 90 * k, dur: .11, vol: .12 }); snd.noise({ type: 'lowpass', freq: 900, dur: .07, vol: .07 }); };
    const ting = (k = 1) => snd.bell(1568 * k, { vol: .03, dur: .6, at: .02 });
    const unpeel = () => { snd.noise({ type: 'bandpass', freq: 900, freq2: 3200, q: 1.3, dur: .14, vol: .045 }); snd.tone({ f: 520, f2: 380, dur: .1, vol: .04 }); };
    const flipSnd = () => snd.noise({ type: 'bandpass', freq: 1500, freq2: 450, q: .7, dur: .34, vol: .055 });
    const stampSnd = () => { snd.tone({ f: 150, f2: 70, dur: .14, vol: .14 }); [1046.5, 1568].forEach((f, i) => snd.bell(f, { at: .05 + i * .08, vol: .04, dur: .9 })); };
    const shimmer = () => [1318.5, 1568, 1760, 2093, 2349, 2637].forEach((f, i) => snd.bell(f, { at: i * .06, vol: .026, dur: .8 }));
    const popSnd = (k = 1) => snd.tone({ f: 600 * k, f2: 1200 * k, dur: .09, vol: .055 });
    const cheerSnd = () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => snd.tone({ f, type: 'triangle', at: i * .09, dur: .5, vol: .06 })); snd.noise({ type: 'bandpass', freq: 1600, q: .5, dur: 1, vol: .04, attack: .15, at: .1 }); };

    // ---- Layout ----
    function layout(w, hh) {
      settle();
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const m = Math.min(w, hh), P = pages();
      const pad = Math.round(clamp(m * .035, 4, 26));
      const rowH = Math.round(Math.max(btn + 6, clamp(hh * .12, 18, 92)));
      const tabW = P > 1 ? Math.round(clamp(m * .035, 6, 24)) : 0;
      const cover = { x: pad, y: pad, w: w - pad * 2 - tabW, h: hh - rowH - pad - Math.round(pad * .5) };
      const ringH = Math.round(clamp(m * .055, 9, 40)), inset = Math.round(clamp(m * .018, 3, 14));
      const page = { x: cover.x + inset, y: cover.y + ringH, w: cover.w - inset * 2, h: cover.h - ringH - inset };
      G = { w, h: hh, m, btn, gap, pad, rowH, tabW, cover, ringH, inset, page };
      box(coverEl, cover);
      coverEl.style.setProperty('--cr', Math.round(clamp(m * .025, 4, 18)) + 'px');
      coverEl.style.setProperty('--st', Math.max(2, Math.round(inset * .4)) + 'px');
      box(backdrop, { x: inset, y: ringH, w: page.w, h: page.h });
      drawBackdrop();
      stage.style.perspective = Math.round(Math.max(w, hh) * 1.7) + 'px';
      fx.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      row.style.height = rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(2, Math.round((rowH - btn) / 2)) + 'px');
      if (pg) { pg.el.remove(); pg = null; }
      stage.querySelectorAll('.page').forEach(e => e.remove());
      redraw();
    }
    // Everything as it stands, whatever was moving.
    function redraw() { settle(); drawStatic(); if (S.count === S.goal) C.showAgain(0); }
    // Behind the page: a sky that shows when the page pops up.
    function drawBackdrop() {
      const dark = C.dark();
      let o = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">`;
      if (dark) {
        const r = C.rng(5);
        for (let i = 0; i < 46; i++) o += `<circle cx="${f1(r() * 400)}" cy="${f1(r() * 220)}" r="${f1(.6 + r() * 1.6)}" fill="#fff" opacity="${f1(.4 + r() * .6)}"/>`;
        o += `<path d="M334,140 a24,24 0 1 0 20,37 a18,18 0 1 1 -20,-37Z" fill="#ffe9a6"/>`;
      } else {
        o += `<circle cx="338" cy="168" r="24" fill="#ffe27a"/><circle cx="338" cy="168" r="36" fill="#ffe27a" opacity=".3"/>`;
      }
      const c = ['#ff7b7b', '#ffb35c', '#ffe46a', '#7fdc8a', '#71b7ff'];
      c.forEach((col, i) => { const R = 190 - i * 13; o += `<path d="M${200 - R},310 A${R},${R} 0 0 1 ${200 + R},310" fill="none" stroke="${col}" stroke-width="13" opacity="${dark ? .28 : .45}"/>`; });
      const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="var(--cloud)" opacity="${dark ? .35 : .95}"><circle cx="-22" cy="6" r="16"/><circle cx="0" cy="-6" r="22"/><circle cx="24" cy="4" r="17"/><rect x="-38" y="6" width="78" height="16" rx="8"/></g>`;
      o += cloud(62, 226, .9) + cloud(352, 238, .75) + cloud(150, 276, .6) + cloud(272, 282, .55);
      backdrop.innerHTML = o + '</svg>';
    }
    // The spots on one page: as big as the page allows.
    function gridFor(n) {
      const pw = G.page.w, ph = G.page.h, pm = Math.round(clamp(G.m * .02, 3, 18)), top = Math.max(pm, Math.round(G.ringH * .62));
      const fit = a => { let b = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), cell = Math.min(a.w / c, a.h / r); if (!b || cell > b.cell + .01) b = { c, r, cell }; } return b; };
      const place = (a, b) => {
        const cell = Math.floor(b.cell), gw = b.c * cell, gh = b.r * cell, x0 = a.x + (a.w - gw) / 2, y0 = a.y + (a.h - gh) / 2, pos = [];
        for (let i = 0; i < n; i++) { const r = Math.floor(i / b.c), c = i % b.c, inRow = r === b.r - 1 ? n - r * b.c : b.c; pos.push({ x: Math.round(x0 + (gw - inRow * cell) / 2 + c * cell), y: Math.round(y0 + r * cell) }); }
        return { cell, pos, c: b.c, r: b.r };
      };
      const a = { x: pm, y: top, w: pw - pm * 2, h: ph - top - pm };
      return place(a, fit(a));
    }
    function ringsSvg(pw, rh) {
      const n = clamp(Math.round(pw / (rh * 2.4)), 3, 16), step = pw / n;
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = f1(step * (i + .5));
        o += `<ellipse cx="${x}" cy="${f1(rh * 1.36)}" rx="${f1(rh * .2)}" ry="${f1(rh * .15)}" fill="var(--hole)"/>`;
        o += `<rect x="${f1(x - rh * .15)}" y="${f1(rh * .1)}" width="${f1(rh * .3)}" height="${f1(rh * 1.32)}" rx="${f1(rh * .15)}" fill="url(#ringG)" stroke="var(--ring-2)" stroke-width="1"/>`;
      }
      return `<svg class="rings" viewBox="0 0 ${f1(pw)} ${f1(rh * 1.8)}" preserveAspectRatio="none" style="top:${-rh}px;height:${f1(rh * 1.8)}px" aria-hidden="true">${o}</svg>`;
    }
    function buildPage(p) {
      const z = sizes(), s0 = starts(), n = z[p], ids = pick(p, n), last = p === z.length - 1, gd = gridFor(n);
      const el = h('div', { class: 'page' });
      box(el, G.page);
      el.style.setProperty('--dg', Math.round(clamp(gd.cell * .19, 8, 28)) + 'px');
      el.insertAdjacentHTML('beforeend', ringsSvg(G.page.w, G.ringH));
      const slots = [];
      for (let i = 0; i < n; i++) {
        const k = s0[p] + i + 1, shiny = last && i === n - 1, id = shiny ? 'shiny' : ids[i], q = gd.pos[i];
        const sl = h('div', { class: 'slot' + (shiny ? ' shiny' : ''), 'data-k': String(k) });
        box(sl, { x: q.x, y: q.y, w: gd.cell, h: gd.cell });
        sl.innerHTML = `<div class="shadow"></div><div class="sil">${silSvg(id, k)}</div><div class="stk"><div class="bob">${stickerSvg(id)}</div></div>` + (shiny ? `<div class="glints">${GLINT.replace('glint', 'glint g1')}${GLINT.replace('glint', 'glint g2')}${GLINT.replace('glint', 'glint g3')}</div>` : '');
        el.appendChild(sl);
        slots.push({ el: sl, k, id, shiny, x: q.x + gd.cell / 2, y: q.y + gd.cell / 2, cell: gd.cell, row: Math.floor(i / gd.c), stk: sl.querySelector('.stk'), bob: sl.querySelector('.bob'), silG: sl.querySelector('.sil g[filter]') });
      }
      const ss = Math.round(clamp(gd.cell * .52, 20, 120));
      const stamp = h('div', { class: 'stamp', hidden: '' });
      stamp.innerHTML = STAMP;
      Object.assign(stamp.style, { width: ss + 'px', height: ss + 'px', right: Math.round(-ss * .22) + 'px', bottom: Math.round(-ss * .22) + 'px' });
      el.appendChild(stamp);
      return { p, el, slots, stamp, cell: gd.cell, rows: gd.r, cols: gd.c, n };
    }
    // Make sure the page for the count is on the stage. "under" and "over" keep the old page for a flip.
    function ensurePage(p, keep) {
      const key = [p, S.goal, G.w, G.h, C.dark() ? 1 : 0, C.seed()].join('|');
      if (pg && pg.key === key && pg.el.isConnected) return null;
      const old = pg && pg.el.isConnected ? pg.el : null;
      const np = buildPage(p);
      np.key = key;
      if (old) old.removeAttribute('id');
      np.el.id = 'page';
      if (old && keep === 'under') stage.insertBefore(np.el, old);
      else if (old && keep === 'over') old.after(np.el);
      else { if (old) old.remove(); stage.appendChild(np.el); }
      pg = np;
      return old;
    }

    // ---- Drawing a count, with nothing moving ----
    function drawStatic(opt = {}) {
      const p = pageOf(S.count), old = ensurePage(p, opt.keep), z = sizes(), on = S.count - starts()[p];
      pg.slots.forEach((sl, i) => {
        sl.el.classList.toggle('on', i < on);
        sl.el.classList.toggle('next', i === on);
        if (sl.silG) sl.silG.setAttribute('filter', `url(#${i === on ? 'silN' : 'silF'})`);
        sl.el.style.zIndex = ''; sl.stk.style.cssText = ''; sl.bob.style.transform = '';
      });
      pg.stamp.hidden = !(on >= z[p] && p < z.length - 1);
      drawTabs();
      setPop(S.count === S.goal);
      syncRow();
      return old;
    }
    function drawTabs() {
      tabsEl.innerHTML = '';
      const P = pages();
      if (P < 2 || !G.tabW) return;
      const p = pageOf(S.count), z = sizes(), s0 = starts(), c = G.cover;
      const top = c.y + G.ringH, avail = c.h - G.ringH - G.inset * 2, slot = avail / P, th = Math.min(slot - Math.max(3, G.m * .012), G.m * .16);
      for (let i = 0; i < P; i++) {
        const done = S.count >= s0[i] + z[i];
        const el = h('div', { class: 'tab' + (done ? ' done' : '') + (i === p ? ' cur' : '') });
        box(el, { x: c.x + c.w - 6, y: Math.round(top + i * slot + (slot - th) / 2), w: G.tabW + 6, h: Math.round(th) });
        if (done && G.tabW >= 10) el.innerHTML = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><polygon points="${starPts(9, 4)}" fill="#fff"/></svg>`;
        tabsEl.appendChild(el);
      }
    }
    // Where a sticker stands in the pop-up: the bottom of its drawing, white edge included, as a share of its box.
    // Anything below that line would sink into the page, and the page would cut it off.
    const FOOT = {};
    function footOf(sl) {
      if (FOOT[sl.id]) return FOOT[sl.id];
      const art = sl.stk.querySelector('g[filter]'), ctm = art && art.getCTM();
      let y = -Infinity;
      if (ctm) {
        const inv = ctm.inverse();
        art.querySelectorAll('path, circle, ellipse, rect, polygon, line').forEach(el => {
          const m = inv.multiply(el.getCTM()), cs = getComputedStyle(el), tag = el.tagName;
          const sw = cs.stroke && cs.stroke !== 'none' ? (parseFloat(cs.strokeWidth) || 0) / 2 : 0;
          if (tag === 'circle' || tag === 'ellipse') {
            // A turned ellipse reaches less far down than its turned box.
            const cx = el.cx.baseVal.value, cy = el.cy.baseVal.value, rx = (tag === 'circle' ? el.r : el.rx).baseVal.value, ry = (tag === 'circle' ? el.r : el.ry).baseVal.value;
            y = Math.max(y, m.b * cx + m.d * cy + m.f + Math.hypot(m.b * rx, m.d * ry) + sw);
            return;
          }
          const b = el.getBBox();
          [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach(([x, yy]) => { y = Math.max(y, m.b * x + m.d * yy + m.f + sw); });
        });
      }
      if (!Number.isFinite(y)) return 90;
      return (FOOT[sl.id] = clamp(y + 50 + 3.6, 80, 108));
    }
    // The pop-up: the page lies back, the stickers stand up. The angle leaves the sky room for the banner.
    function setPop(on) {
      popped = on;
      const el = pg.el;
      el.classList.toggle('p3d', on);
      el.classList.toggle('popped', on);
      el.style.transformOrigin = '';
      if (!on) { el.style.transform = ''; banner.hidden = true; C.banner(false); theta = 0; return; }
      const list = onSlots(), wr = win.getBoundingClientRect();
      list.forEach(s => {
        const f = footOf(s), ins = s.shiny ? -3 : 4, fs = ins + f * (100 - ins * 2) / 100;
        s.stk.style.transformOrigin = `50% ${f1(f)}%`;
        Object.assign(s.el.querySelector('.shadow').style, { top: f1(fs - 7.5) + '%', bottom: 'auto' });
      });
      const need = clamp(G.m * .17, 22, 128) * .85 + G.m * .03;
      let top = 0;
      for (const th of [54, 60, 66]) {
        el.style.transform = `rotateX(${th}deg)`;
        list.forEach(s => { s.stk.style.transform = `rotateX(${-th}deg)`; });
        top = Math.min(...list.map(s => s.stk.getBoundingClientRect().top)) - wr.top;
        theta = th;
        if (top - G.cover.y >= need) break;
      }
      placeBanner(top);
    }
    function placeBanner(top) {
      const c = G.cover, gb = Math.max(3, G.m * .015), y0 = c.y + gb, band = top - gb - y0;
      const bh = Math.round(Math.max(18, Math.min(clamp(G.m * .17, 22, 128), band)));
      const bw = Math.round(Math.min(c.w * .94, Math.max(bh * 5.5, c.w * .62)));
      box(banner, { x: Math.round(c.x + (c.w - bw) / 2), y: Math.round(y0 + Math.max(0, (band - bh) / 2)), w: bw, h: bh });
      banner.style.setProperty('--nb', Math.round(bh * .3) + 'px');
      banner.hidden = false;
      bannerText.textContent = C.reward();
      bannerText.style.padding = `0 ${Math.round(bh * .5)}px`;
      const small = C.fit(bannerText, bh * .64, 9) < 11;
      if (small) banner.hidden = true;
      C.banner(small);
    }
    function syncRow() {
      const atGoal = S.count === S.goal, oneLeft = S.count === S.goal - 1 && S.goal >= 2;
      const aw = Math.max(40, G.w - (G.btn + G.gap + 6) * 2);
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      sayEl.textContent = t('stickerBook.last');
      countEl.hidden = atGoal; sayEl.hidden = !oneLeft;
      if (atGoal) return;
      const fs = G.rowH * .6, gapW = Math.round(fs * .35);
      row.style.gap = gapW + 'px';
      countEl.style.fontSize = fs + 'px'; sayEl.style.fontSize = fs * .78 + 'px';
      let need = countEl.scrollWidth + (oneLeft ? sayEl.scrollWidth + gapW : 0), k = Math.min(1, aw / need);
      if (oneLeft && k < .72) { countEl.hidden = true; k = Math.min(1, aw / sayEl.scrollWidth); }
      countEl.style.fontSize = Math.max(9, fs * k * .98) + 'px';
      sayEl.style.fontSize = Math.max(9, fs * .78 * k * .98) + 'px';
    }

    // ---- Moving ----
    function settle() {
      anims.forEach(a => { try { a.cancel(); } catch (e) { /* gone */ } });
      anims.clear();
      temps.forEach(e => e.remove()); temps = [];
      timers.forEach(clearTimeout); timers = [];
      fx.innerHTML = '';
      clearTimeout(glanceT);
      resetPupils();
      banner.style.transform = '';
      standAt = 0;
    }
    const slotFor = k => pg.slots.find(s => s.k === k);
    // A sticker peels off somewhere off to the right, flies in, and slaps down.
    function flyIn(sl, o = {}) {
      const big = !!o.big, dur = big ? 760 : 520, delay = o.delay || 0;
      const cx = G.page.x + sl.x, cy = G.page.y + sl.y, dx = G.w + sl.cell * .7 - cx, dy = G.h * .82 - cy;
      sl.el.style.zIndex = '3';
      anim(sl.stk, [
        { transform: `translate(${f1(dx)}px, ${f1(dy)}px) rotate(${big ? 220 : 34}deg) scale(${big ? 1.7 : 1.35})` },
        { transform: `translate(${f1(dx * .08)}px, ${f1(-sl.cell * .22)}px) rotate(-6deg) scale(1.16)`, offset: .62 },
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1.1, .88)', offset: .84 },
        { transform: 'none' }
      ], { duration: dur, delay, easing: 'cubic-bezier(.25,.7,.35,1)', fill: 'backwards' }).finished.then(() => { sl.el.style.zIndex = ''; }, () => {});
      later(peel, delay);
      later(() => {
        slap(big ? .8 : 1 + (sl.k % 5) * .03);
        if (!big) ting(1 + (sl.k % 7) * .06);
        anim(sl.el.querySelector('.shine'), [{ transform: 'translateX(0px)' }, { transform: 'translateX(270px)' }], { duration: 520, easing: 'ease-in-out' });
        impact(sl, big);
        glance(sl);
      }, delay + dur * .84);
      return delay + dur;
    }
    // Every sticker on the page turns its eyes to the new one, then looks back.
    function glance(target) {
      if (S.rm || !pg) return;
      clearTimeout(glanceT);
      onSlots().forEach(sl => {
        if (sl === target) return;
        const dx = target.x - sl.x, dy = target.y - sl.y, d = Math.hypot(dx, dy) || 1;
        sl.el.querySelectorAll('.stk g[filter] .pup').forEach(pu => { const m = +pu.dataset.m; pu.style.transform = `translate(${f1(dx / d * m)}px, ${f1(dy / d * m)}px)`; });
      });
      glanceT = setTimeout(resetPupils, 1500);
    }
    function resetPupils() { if (pg) pg.el.querySelectorAll('.pup').forEach(p => { p.style.transform = ''; }); }
    function impact(sl, big) {
      if (S.rm) return;
      const cx = G.page.x + sl.x, cy = G.page.y + sl.y, R = sl.cell * .5, n = big ? 10 : 6;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + .35;
        const ln = sv('line', { x1: f1(cx + Math.cos(a) * R * .9), y1: f1(cy + Math.sin(a) * R * .9), x2: f1(cx + Math.cos(a) * R * 1.18), y2: f1(cy + Math.sin(a) * R * 1.18), stroke: big ? '#ffc53d' : 'var(--impact)', 'stroke-width': f1(Math.max(1.5, R * .06)), 'stroke-linecap': 'round' });
        ln.style.transformOrigin = `${f1(cx)}px ${f1(cy)}px`;
        fx.appendChild(ln);
        anim(ln, [{ opacity: 1, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: big ? 520 : 320, easing: 'ease-out' }).finished.then(() => ln.remove(), () => ln.remove());
      }
    }
    function stepIn() {
      settle();
      drawStatic();
      const sl = slotFor(S.count), z = sizes(), p = pageOf(S.count), full = S.count === starts()[p] + z[p];
      if (S.rm) { slap(); if (full) stampSnd(); C.busy(80); return; }
      const end = flyIn(sl);
      if (full && !pg.stamp.hidden) stampIn(end + 80);
      C.busy(end + (full ? 600 : 120));
    }
    function stampIn(delay) {
      anim(pg.stamp, [{ transform: 'scale(2.6) rotate(-50deg)', opacity: 0 }, { transform: 'scale(.86) rotate(8deg)', opacity: 1, offset: .62 }, { transform: 'none', opacity: 1 }],
        { duration: 460, delay, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' });
      later(stampSnd, delay + 260);
    }
    function stepOut(fromK) {
      settle();
      const sl = slotFor(fromK);
      drawStatic();
      unpeel();
      if (S.rm || !sl) { C.busy(80); return; }
      sl.stk.style.visibility = 'visible';
      sl.el.style.zIndex = '3';
      const done = () => { sl.stk.style.visibility = ''; sl.el.style.zIndex = ''; };
      anim(sl.stk, [{ transform: 'none', opacity: 1 }, { transform: `translate(0px, ${f1(-sl.cell * .12)}px) rotate(-10deg) scale(1.12)`, opacity: 1, offset: .3 },
        { transform: `translate(${f1(G.w * .5)}px, ${f1(G.h * .3)}px) rotate(40deg) scale(1.3)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.7,.4)' }).finished.then(done, done);
      C.busy(440);
    }
    // A full page flips up and away over the rings. The next sticker lands on the fresh page.
    function flipForward() {
      settle();
      const old = drawStatic({ keep: 'under' }), sl = slotFor(S.count);
      if (S.rm || !old) { if (old) old.remove(); slap(); C.busy(80); return; }
      temps.push(old);
      old.style.transformOrigin = '50% 0%';
      old.classList.remove('p3d', 'popped');
      anim(old, [{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(78deg)', opacity: 1, offset: .8 }, { transform: 'rotateX(96deg)', opacity: 0 }],
        { duration: 560, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards' }).finished.then(() => old.remove(), () => {});
      flipSnd();
      const end = flyIn(sl, { delay: 480 });
      C.busy(end + 120);
    }
    // Back from the first sticker of a page: the full page before it flips back down.
    function flipBack() {
      settle();
      const old = drawStatic({ keep: 'over' });
      if (S.rm || !old) { if (old) old.remove(); unpeel(); C.busy(80); return; }
      temps.push(old);
      const ne = pg.el;
      ne.style.transformOrigin = '50% 0%';
      anim(ne, [{ transform: 'rotateX(96deg)', opacity: 0 }, { transform: 'rotateX(80deg)', opacity: 1, offset: .15 }, { transform: 'rotateX(0deg)', opacity: 1 }],
        { duration: 520, easing: 'cubic-bezier(.3,.6,.4,1)' }).finished.then(() => { old.remove(); ne.style.transformOrigin = ''; }, () => {});
      flipSnd();
      C.busy(560);
    }

    // ---- The goal ----
    const T_FOIL = 820, T_POP = 1600, T_BAN = 2350;
    function payoff() {
      settle();
      const old = drawStatic();
      if (old) old.remove();
      if (S.rm) { slap(.8); cheerSnd(); C.showAgain(0); return; }
      C.busy(4900);
      const list = onSlots(), shiny = slotFor(S.goal), th = theta;
      // Made first so the shiny sticker's flight wins while it runs. Until the pop, they hold the page flat.
      anim(pg.el, [{ transform: 'rotateX(0deg)' }, { transform: `rotateX(${th + 6}deg)`, offset: .7 }, { transform: `rotateX(${th}deg)` }],
        { duration: 680, delay: T_POP, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' });
      const rows = pg.rows;
      list.forEach(sl => {
        const fromFront = rows - 1 - sl.row;
        anim(sl.stk, [{ transform: 'rotateX(0deg)' }, { transform: `rotateX(${-th - 16}deg)`, offset: .62 }, { transform: `rotateX(${-th}deg)` }],
          { duration: 520, delay: T_POP + 180 + fromFront * 120, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
        anim(sl.el.querySelector('.shadow'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: T_POP + 300 + fromFront * 120, fill: 'backwards' });
        anim(sl.el.querySelector('.foil'), [{ transform: 'translateX(0px)' }, { transform: 'translateX(330px)' }], { duration: 700, delay: T_FOIL + (sl.x / G.page.w) * 420, easing: 'ease-in-out' });
        later(() => popSnd(1 + fromFront * .12), T_POP + 260 + fromFront * 120);
      });
      anim(banner, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1.06)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }],
        { duration: 520, delay: T_BAN, easing: 'ease-out', fill: 'backwards' });
      const end = flyIn(shiny, { big: true });
      later(() => burst(shiny), end - 90);
      later(shimmer, T_FOIL);
      later(() => { cheerSnd(); confetti(); }, T_BAN);
      const popEnd = T_POP + 180 + (rows - 1) * 120 + 520;
      // Until every sticker stands, a tap waits. A wave now would squash them flat on the page.
      standAt = performance.now() + popEnd;
      later(wave, Math.max(T_BAN + 320, popEnd + 60));
      C.showAgain(T_BAN + 900);
    }
    function burst(sl) {
      if (S.rm) return;
      const cx = G.page.x + sl.x, cy = G.page.y + sl.y, R = sl.cell * .6, s = Math.max(4, sl.cell * .1);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + .2, el = sv('polygon', { points: starPts(s, s * .4), fill: i % 2 ? '#ffd23f' : '#ff9fd6' });
        fx.appendChild(el);
        anim(el, [{ transform: `translate(${f1(cx)}px, ${f1(cy)}px) scale(.3)`, opacity: 1 }, { transform: `translate(${f1(cx + Math.cos(a) * R * 1.4)}px, ${f1(cy + Math.sin(a) * R * 1.4)}px) scale(1) rotate(90deg)`, opacity: 0 }],
          { duration: 640, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => el.remove(), () => el.remove());
      }
    }
    // A stadium wave, left to right.
    function wave() {
      if (!pg || S.rm || !popped) return;
      const list = onSlots(), xs = [...new Set(list.map(s => Math.round(s.x)))].sort((a, b) => a - b);
      // The sticker itself moves: in the pop-up, a box clips anything that moves inside it.
      const base = `rotateX(${-theta}deg)`;
      list.forEach(sl => {
        const c = xs.indexOf(Math.round(sl.x));
        anim(sl.stk, [{ transform: base }, { transform: `${base} translateY(-24%) rotate(-5deg)`, offset: .38 }, { transform: `${base} translateY(3%) rotate(2deg)`, offset: .72 }, { transform: base }],
          { duration: 560, delay: c * 85, easing: 'ease-in-out' });
      });
      xs.forEach((x, i) => later(() => snd.tone({ f: 523.25 * Math.pow(2, i / xs.length), type: 'triangle', dur: .12, vol: .035 }), i * 85 + 160));
    }
    function confetti() {
      if (S.rm) return;
      const r = C.rng(C.seed(99)), n = Math.round(clamp(G.w * G.h / 9000, 22, 64));
      const cols = ['#ff5a5f', '#ffb03a', '#ffe14d', '#5fd16f', '#4aa8ff', '#b07cf0', '#ff7eb6'];
      for (let i = 0; i < n; i++) {
        const x = r() * G.w, s = clamp(G.m * .022, 4, 16) * (.7 + r() * .6), col = cols[i % cols.length];
        const el = sv('g', {});
        el.innerHTML = i % 3 ? `<rect x="${f1(-s / 2)}" y="${f1(-s * .3)}" width="${f1(s)}" height="${f1(s * .6)}" rx="${f1(s * .15)}" fill="${col}"/>` : `<polygon points="${starPts(s * .7, s * .3)}" fill="${col}"/>`;
        fx.appendChild(el);
        const dx = (r() - .5) * G.w * .2, rot = (r() - .5) * 900;
        anim(el, [{ transform: `translate(${f1(x)}px, ${f1(-s * 2)}px) rotate(0deg)` }, { transform: `translate(${f1(x + dx)}px, ${f1(G.h + s * 2)}px) rotate(${f1(rot)}deg)` }],
          { duration: 1400 + r() * 800, delay: r() * 400, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'backwards' }).finished.then(() => el.remove(), () => el.remove());
      }
    }
    // New book: the pop-up folds flat, the page flips away, and a new album's first page is under it.
    function newBook() {
      settle();
      const wasPop = popped, th = theta, oldSlots = pg ? pg.slots : [];
      const old = drawStatic({ keep: 'under' });
      if (S.rm || !old) { if (old) old.remove(); C.busy(80); return; }
      temps.push(old);
      C.busy(1100);
      let d = 0;
      if (wasPop) {
        anim(old, [{ transform: `rotateX(${th}deg)` }, { transform: 'rotateX(0deg)' }], { duration: 380, easing: 'ease-in-out', fill: 'forwards' });
        oldSlots.forEach(s => {
          anim(s.stk, [{ transform: `rotateX(${-th}deg)` }, { transform: 'rotateX(0deg)' }], { duration: 380, easing: 'ease-in-out', fill: 'forwards' });
          if (s.el.classList.contains('on')) anim(s.el.querySelector('.shadow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
        });
        d = 400;
      }
      later(() => {
        old.style.transformOrigin = '50% 0%';
        anim(old, [{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(78deg)', opacity: 1, offset: .8 }, { transform: 'rotateX(96deg)', opacity: 0 }],
          { duration: 560, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards' }).finished.then(() => old.remove(), () => {});
        flipSnd();
      }, d);
    }
    // Now and then one sticker blinks.
    function blinkOne() {
      if (S.rm || !pg || document.hidden) return;
      const list = onSlots();
      if (!list.length) return;
      const sl = list[Math.floor(Math.random() * list.length)];
      sl.el.querySelectorAll('.stk g[filter] .eye').forEach(e => e.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 170, easing: 'ease-in-out' }));
    }

    setInterval(blinkOne, 2300);

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { newBook(); return; }
        if (o.instant || o.dir === 0) { redraw(); return; }
        const fromP = pageOf(o.from), toP = pageOf(o.to);
        if (o.dir > 0) {
          if (o.to === S.goal) payoff();
          else if (toP !== fromP) flipForward();
          else stepIn();
        } else {
          if (o.from === S.goal) { settle(); drawStatic(); unpeel(); C.busy(120); }
          else if (toP !== fromP) flipBack();
          else stepOut(o.from);
        }
      },
      bump(dir) { if (dir > 0 && popped && !S.rm && performance.now() >= standAt) { wave(); C.busy(900); } },
      theme() { drawBackdrop(); redraw(); },
      motion() { redraw(); },
      state() {
        return { page: pageOf(S.count), pages: pages(), onPage: onSlots().length, ids: pg ? pg.slots.map(s => s.id) : [], popped };
      }
    };
  }
});
