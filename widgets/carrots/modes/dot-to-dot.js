/*
 * Dot to dot.
 * A sketchbook page with numbered dots. A jumbo pencil with googly eyes draws one fat line to the next dot each step.
 * Only the next dot wears a big number, so the class can read it from the back. Back flips the pencil and erases.
 * The last step joins back to dot 1: the pencil takes a bow, the drawing is colored in, peels off the page as a
 * sticker, and comes alive. The page says what it is, and then the reward. New page flips the sketchbook to a fresh mystery.
 * Each picture is one drawn outline. The dots are spaced along it for any goal, and the line follows its curve,
 * so every goal from 3 to 40 makes the same picture.
 */
Carrots.mode({
  key: 'dot-to-dot',
  again: 'dotToDot.newPage',
  css: `
    /* ---- Dot to dot ---- */
    :root {
      --paper: #fffdf5; --paper-2: #f4eddc; --rule: rgba(70, 110, 190, .14); --ink: #2b2a45; --sticker-ink: #2b2a45;
      --num: #5f5878; --badge: #f2552c; --badge-ring: #fff; --star: #ffc21a; --star-text: #3a2600; --label: #3a3550;
      --ring: #9aa1ad; --hole: #d8cfba; --dust: #d9cdb4; --crumb: #ff8fa3;
    }
    :root[data-dark="1"] {
      --paper: #283041; --paper-2: #1b202b; --rule: rgba(170, 195, 255, .1); --ink: #f6f1e3; --sticker-ink: #2b2a45;
      --num: #c3bdd6; --badge: #ff6b3d; --badge-ring: #283041; --star: #ffcb2e; --star-text: #3a2600; --label: #f6f1e3;
      --ring: #8a92a2; --hole: #10131a; --dust: #56607a; --crumb: #ff9fb0;
    }
    #win { background: radial-gradient(120% 100% at 50% 40%, var(--paper), var(--paper-2)); }
    #page { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
    #row { position: absolute; left: 0; right: 0; pointer-events: none; }
    #label {
      position: absolute; top: 0; height: 100%; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; font-weight: 800; color: var(--label); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #label.wrap { white-space: normal; text-align: center; line-height: 1.04; text-wrap: balance; }
    #label[hidden] { display: none; }
    #label.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    .flip { position: absolute; inset: 0; z-index: 20; pointer-events: none; transform-origin: 50% 0;
      background: radial-gradient(120% 100% at 50% 40%, var(--paper), var(--paper-2)); box-shadow: 0 8px 22px rgba(0, 0, 0, .22); }
    .flip svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

    #page .num { font-weight: 800; fill: var(--num); font-variant-numeric: tabular-nums; }
    #page .btxt { font-weight: 850; font-variant-numeric: tabular-nums; }
    #page.stuck #line { stroke: var(--sticker-ink); }
    #peel, #alive, #shape, .blink, .spout, .flame, .ear, .drop, .puff, .heart, .dust circle, .pulse, #pBody { transform-box: fill-box; transform-origin: center; }
    .pulse { animation: pulse 1.8s ease-out infinite; }
    @keyframes pulse { from { transform: scale(1); opacity: .75; } to { transform: scale(1.7); opacity: 0; } }

    /* Alive: each picture has its own little loop. */
    #alive.on.bob { animation: bob 2.8s ease-in-out infinite; }
    #alive.on.hover { animation: hover 1.3s ease-in-out infinite; }
    #alive.on.stomp { animation: stomp 1.8s ease-in-out infinite; transform-origin: 50% 100%; }
    #alive.on.tilt { animation: tilt 2.6s ease-in-out infinite; transform-origin: 50% 100%; }
    #alive.on.flap { animation: bob 1.8s ease-in-out infinite; }
    #alive.on.flap #shape { animation: flap 1.8s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3%); } }
    @keyframes hover { 0%, 100% { transform: translateY(0) rotate(-1.2deg); } 50% { transform: translateY(-4%) rotate(1.2deg); } }
    @keyframes stomp { 0%, 30%, 100% { transform: none; } 42% { transform: translateY(-5%) rotate(-1.5deg); } 52% { transform: scale(1.04, .94); } 64% { transform: none; } }
    @keyframes tilt { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes flap { 0%, 30%, 100% { transform: scaleX(1); } 8%, 22% { transform: scaleX(.34); } 15% { transform: scaleX(.9); } }
    #alive.on .blink { animation: blink 4.4s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .spout { transform-origin: 50% 100%; }
    #alive.on .spout { animation: spout 2.4s ease-in-out infinite; }
    @keyframes spout { 0%, 100% { transform: scaleY(.25); opacity: .35; } 40% { transform: scaleY(1.06); opacity: 1; } 70% { transform: scaleY(1); opacity: 1; } }
    .flame { transform-origin: 50% 0; }
    #alive.on .flame { animation: flame .15s ease-in-out infinite alternate; }
    @keyframes flame { from { transform: scaleY(.84) scaleX(.96); } to { transform: scaleY(1.12) scaleX(1.04); } }
    #alive.on .drop { animation: fly 1.8s ease-out infinite; }
    #alive.on .puff { animation: fly 1.3s ease-out infinite; }
    @keyframes fly { 0% { transform: translate(calc(-1 * var(--dx)), calc(-1 * var(--dy))) scale(.4); opacity: 0; } 20%, 70% { opacity: 1; } 100% { transform: translate(0, 3px) scale(1); opacity: 0; } }
    #alive.on .heart { animation: heart 2.6s ease-out infinite; }
    @keyframes heart { 0% { transform: translateY(12px) scale(.4); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-10px) scale(1); opacity: 0; } }
    .dust circle { opacity: 0; }
    #alive.on .dust circle { animation: dust 1.8s ease-out infinite; }
    @keyframes dust { 0%, 50% { transform: scale(.3); opacity: 0; } 56% { opacity: .9; } 85%, 100% { transform: scale(1.8); opacity: 0; } }
    .ear { transform-origin: 8% 24%; }
    #alive.on .ear { animation: ear 1.5s ease-in-out infinite; }
    @keyframes ear { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-12deg) scaleX(.92); } }
    body.rm #page, body.rm #page * { animation: none !important; }
  `,
  html: `
    <svg id="page" aria-hidden="true"></svg>
    <div id="row"><div id="label"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const n1 = v => Math.round(v * 10) / 10, f3 = v => +v.toFixed(3);
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('page'), row = $('row'), label = $('label');

    // ---- The pictures. Each is one closed outline in its own box. The dots are spaced along it for any goal. ----
    const INK = '#1d1b2b';
    const eye = (x, y, r) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n1(r * 1.2)}" fill="${INK}"/><circle cx="${n1(x + r * .35)}" cy="${n1(y - r * .45)}" r="${n1(r * .4)}" fill="#fff"/></g>`;
    const line = (d, sw, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f3(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const cheek = (x, y, rx = 7, ry = 4.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ff7f9c" opacity=".55"/>`;
    // A drop or puff rests at (x, y); when alive it flies there from (x - dx, y - dy).
    const fly = (cls, x, y, dx, dy, r, c, delay) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${c}" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${delay}s"/>`;
    const heart = (x, y, r, delay) => `<path class="heart" style="animation-delay:${delay}s" d="M${x},${y + r} C${n1(x - r * 1.6)},${n1(y - r * .2)} ${n1(x - r * .6)},${n1(y - r * 1.4)} ${x},${n1(y - r * .4)} C${n1(x + r * .6)},${n1(y - r * 1.4)} ${n1(x + r * 1.6)},${n1(y - r * .2)} ${x},${y + r}Z" fill="#ff6f91"/>`;
    const PICS = {
      whale: { box: [200, 126], fill: '#4da6e8', loop: 'bob',
        d: 'M26,86 C40,112 80,118 112,114 C140,110 160,96 170,80 C180,64 186,50 198,34 C190,34 182,36 176,40 C172,32 166,26 160,22 C162,34 164,44 160,56 C146,44 116,30 80,32 C46,34 22,56 26,86 Z',
        inside: sw => `<ellipse cx="96" cy="126" rx="80" ry="25" fill="#fff" opacity=".38"/>` + line('M44,103 Q84,116 130,108', sw * .8, 'rgba(255,255,255,.75)') +
          cheek(74, 80) + eye(58, 62, 5.5) + line('M32,86 Q50,98 70,88', sw),
        extras: sw => `<g class="spout">${line('M92,33 C91,24 92,16 92,8 M91,32 C86,22 78,16 68,15 M93,32 C98,22 106,16 116,15', sw * 2.4, '#6cc0f3')}</g>` +
          fly('drop', 62, 20, -28, -14, 3.6, '#6cc0f3', 0) + fly('drop', 122, 20, 28, -14, 3.6, '#6cc0f3', .6) + fly('drop', 92, 3, 0, -28, 3.2, '#6cc0f3', 1.2),
        snd() { C.snd.tone({ f: 190, f2: 120, dur: 1, vol: .09 }); C.snd.noise({ freq: 2400, freq2: 900, q: .7, dur: .7, vol: .04, at: .2 }); } },
      rocket: { box: [120, 190], fill: '#ff6f61', loop: 'hover',
        d: 'M60,152 L80,152 L74,138 L86,138 L114,154 L112,128 C110,118 100,106 86,98 L86,58 C86,32 74,16 60,4 C46,16 34,32 34,58 L34,98 C20,106 10,118 8,128 L6,154 L34,138 L46,138 L40,152 Z',
        inside: sw => `<path d="M0,0 H120 V40 H0 Z" fill="#fff" opacity=".35"/><path d="M86,94 H120 V160 H86 Z M0,94 H34 V160 H0 Z" fill="#000" opacity=".14"/>` +
          `<rect x="20" y="110" width="80" height="9" fill="#fff" opacity=".5"/>` +
          `<circle cx="60" cy="72" r="15" fill="#eef4f9" stroke="${INK}" stroke-width="${f3(sw)}"/><circle cx="60" cy="72" r="10.5" fill="#8fd3ff"/>` +
          eye(56, 71, 1.9) + eye(64, 71, 1.9) + line('M56.5,75.5 Q60,78.5 63.5,75.5', sw * .7) + line('M52.5,67 Q54.5,63.5 58,63', sw * .7, '#fff'),
        extras: () => `<g class="flame"><path d="M44,153 C45,169 53,178 60,188 C67,178 75,169 76,153 Z" fill="#ff9f1c"/><path d="M51,153 C52,165 56,172 60,179 C64,172 68,165 69,153 Z" fill="#ffe66d"/></g>` +
          fly('puff', 30, 182, -18, 22, 6, '#c9ced8', 0) + fly('puff', 92, 182, 18, 22, 6, '#c9ced8', .45) + fly('puff', 18, 172, -30, 14, 4.5, '#c9ced8', .9),
        snd() { C.snd.noise({ type: 'lowpass', freq: 420, dur: 1.3, vol: .08, attack: .1 }); C.snd.tone({ f: 220, f2: 880, dur: .9, vol: .05, type: 'triangle' }); } },
      dino: { box: [220, 148], fill: '#77c96a', loop: 'stomp',
        d: 'M8,104 C40,96 62,62 100,58 C130,54 148,62 156,72 C162,56 164,34 172,22 C180,10 202,10 210,22 C216,30 212,40 200,40 C190,40 186,52 182,84 C180,100 180,112 180,126 L180,140 L162,140 L162,116 C146,120 122,120 106,116 L106,140 L88,140 L88,110 C60,108 32,108 8,104 Z',
        inside: sw => `<g fill="#3f9a3a" opacity=".5"><circle cx="96" cy="70" r="7"/><circle cx="120" cy="66" r="5.5"/><circle cx="78" cy="80" r="5"/><circle cx="140" cy="76" r="4.5"/><circle cx="58" cy="88" r="4"/></g>` +
          `<ellipse cx="134" cy="121" rx="46" ry="12" fill="#fff" opacity=".35"/>` + cheek(202, 30, 3.6, 2.4) + eye(194, 23, 3.6) + line('M199,34 Q205,37 210,31', sw * .8),
        extras: () => `<g class="dust" fill="var(--dust)"><circle cx="156" cy="141" r="5"/><circle cx="186" cy="141" r="5"/><circle cx="82" cy="141" r="5"/><circle cx="112" cy="141" r="5"/></g>`,
        snd() { C.snd.tone({ f: 240, f2: 110, dur: .55, vol: .09, type: 'sawtooth', lp: 900 }); C.snd.tone({ f: 70, f2: 50, dur: .25, vol: .12, at: .55 }); } },
      butterfly: { box: [200, 140], fill: '#b07cf2', loop: 'flap',
        d: 'M100,50 C116,22 166,2 186,22 C200,38 186,66 152,74 C178,84 184,114 162,128 C142,140 114,122 104,102 C103,112 102,120 100,124 C98,120 97,112 96,102 C86,122 58,140 38,128 C16,114 22,84 48,74 C14,66 0,38 14,22 C34,2 84,22 100,50 Z',
        inside: () => `<g fill="#fff" opacity=".5"><circle cx="152" cy="40" r="11"/><circle cx="48" cy="40" r="11"/><circle cx="146" cy="108" r="8"/><circle cx="54" cy="108" r="8"/></g>` +
          `<g fill="#ffd166"><circle cx="175" cy="30" r="5"/><circle cx="25" cy="30" r="5"/><circle cx="162" cy="120" r="4"/><circle cx="38" cy="120" r="4"/></g>`,
        // The head and feelers stick out of the wings, so the sticker's white edge goes around them too.
        stick: (sw, bw) => line('M96,40 C92,28 86,22 78,19 M104,40 C108,28 114,22 122,19', sw * 1.1 + bw * .6, '#fff') +
          `<circle cx="78" cy="19" r="${f3(3.6 + bw * .3)}" fill="#fff"/><circle cx="122" cy="19" r="${f3(3.6 + bw * .3)}" fill="#fff"/><circle cx="100" cy="47" r="${f3(10 + bw * .3)}" fill="#fff"/>`,
        extras: sw => `<ellipse cx="100" cy="88" rx="7" ry="36" fill="#3b2f4a"/>` + line('M96,40 C92,28 86,22 78,19 M104,40 C108,28 114,22 122,19', sw * 1.1, '#3b2f4a') +
          `<circle cx="78" cy="19" r="3.6" fill="#3b2f4a"/><circle cx="122" cy="19" r="3.6" fill="#3b2f4a"/><circle cx="100" cy="47" r="10" fill="#3b2f4a"/>` +
          `<circle cx="96.5" cy="46" r="2.2" fill="#fff"/><circle cx="103.5" cy="46" r="2.2" fill="#fff"/>` + line('M97,51 Q100,53.5 103,51', sw * .6, '#fff'),
        snd() { [1568, 1976, 2349, 2637, 3136].forEach((f, i) => C.snd.bell(f, { at: i * .07, vol: .03, dur: .6 })); } },
      cat: { box: [164, 166], fill: '#ffa94d', loop: 'tilt',
        d: 'M80,162 L40,162 C30,140 30,110 46,92 C34,82 30,66 34,52 L30,16 L56,34 C70,30 90,30 104,34 L130,16 L126,52 C130,66 126,82 114,92 C128,108 130,128 126,146 C134,150 142,148 146,138 C148,124 146,108 142,96 C140,88 148,86 150,92 C156,108 160,136 154,152 C150,160 140,162 126,162 Z',
        inside: sw => `<ellipse cx="80" cy="144" rx="28" ry="24" fill="#fff" opacity=".38"/>` +
          `<path d="M35,25 L50,36 L38,45 Z M125,25 L110,36 L122,45 Z" fill="#ff9fb4"/>` + line('M72,36 L74,45 M80,34 L80,45 M88,36 L86,45', sw * .9, '#e07f22') +
          cheek(50, 80) + cheek(110, 80) + eye(62, 64, 5.5) + eye(98, 64, 5.5) +
          `<path d="M76,75 L84,75 L80,80 Z" fill="#ff7f99"/>` + line('M80,80 q-4,6 -9,3 M80,80 q4,6 9,3', sw * .8),
        extras: sw => line('M62,80 L38,76 M62,84 L38,90 M98,80 L122,76 M98,84 L122,90', sw * .55) + heart(136, 40, 6, 0) + heart(152, 22, 4.5, 1.3),
        snd() { C.snd.tone({ f: 540, f2: 820, type: 'triangle', dur: .14, vol: .07 }); C.snd.tone({ f: 760, f2: 700, dur: .12, vol: .05, at: .13 }); } },
      elephant: { box: [200, 148], fill: '#a6b1c9', loop: 'bob',
        d: 'M46,40 C60,20 110,18 140,26 C170,34 186,56 184,86 C184,100 182,112 180,120 L180,142 L158,142 L158,120 C140,124 116,124 100,120 L100,142 L78,142 L78,112 C70,108 62,100 58,92 C52,104 50,122 40,132 C34,138 24,138 22,130 C20,124 26,122 28,126 C34,114 30,92 30,76 C30,60 39,50 46,40 Z',
        inside: () => `<g fill="#fff" opacity=".65"><circle cx="84" cy="141" r="3"/><circle cx="94" cy="141" r="3"/><circle cx="164" cy="141" r="3"/><circle cx="174" cy="141" r="3"/></g>` +
          cheek(60, 78, 6, 4) + eye(50, 57, 4.2),
        stick: (sw, bw) => line('M183,90 C190,100 193,108 191,117 M191,117 l-3.5,6 M191,117 l0,7 M191,117 l3.5,6', sw * 1.1 + bw * .6, '#fff'),
        extras: sw => line('M183,90 C190,100 193,108 191,117 M191,117 l-3.5,6 M191,117 l0,7 M191,117 l3.5,6', sw * 1.1) +
          `<g class="ear"><path d="M70,44 C98,34 114,56 110,80 C106,100 84,106 72,96 C66,80 66,58 70,44 Z" fill="#8f9bb8" stroke="${INK}" stroke-width="${f3(sw)}" stroke-linejoin="round"/>` +
          `<path d="M77,54 C92,50 102,62 100,78 C98,90 86,94 79,88 Z" fill="#ffb3c6" opacity=".55"/></g>` +
          `<path d="M57,92 C54,103 46,108 37,106 C44,102 50,97 52,90 Z" fill="#fffaf0" stroke="${INK}" stroke-width="${f3(sw * .8)}" stroke-linejoin="round"/>` +
          fly('drop', 10, 98, -12, -30, 3.4, '#6cc0f3', 0) + fly('drop', 24, 90, 2, -38, 3.6, '#6cc0f3', .5) + fly('drop', 4, 112, -18, -16, 3, '#6cc0f3', 1),
        snd() { C.snd.tone({ f: 300, f2: 560, dur: .65, vol: .08, type: 'sawtooth', lp: 1600 }); C.snd.tone({ f: 450, f2: 840, dur: .5, vol: .04, type: 'square', lp: 1400, at: .05 }); } }
    };
    const KINDS = Object.keys(PICS);

    let kind = 'whale', naming = false, turn = 0;   // turn goes up at each redraw: an ending that still plays stops
    let G = { next: -2 }, E = {}, drawS = 0, eraseF = 0, anim = null, alive = false, paStatic = false;

    // ---- The page ----
    function paperSvg() {
      const g = G, gap = clamp(g.h * .075, 16, 54);
      let o = '';
      for (let y = g.top + gap; y < g.h - 2; y += gap) o += `<line x1="0" x2="${g.w}" y1="${n1(y)}" y2="${n1(y)}" stroke="var(--rule)" stroke-width="${n1(Math.max(1, gap * .045))}"/>`;
      if (g.ring) {
        const r = g.ring, step = r * 4.6, n = Math.max(1, Math.floor((g.w - r * 4) / step)), x0 = (g.w - (n - 1) * step) / 2;
        o += '<g id="rings">';
        for (let i = 0; i < n; i++) {
          const x = x0 + i * step;
          o += `<circle cx="${n1(x)}" cy="${n1(r * 2.2)}" r="${n1(r * .6)}" fill="var(--hole)"/><path d="M${n1(x)},${n1(r * 2.2)} C${n1(x)},${n1(r * .8)} ${n1(x + r * .3)},${n1(r * .1)} ${n1(x + r * 1.1)},${n1(-r * .4)}" stroke="var(--ring)" stroke-width="${n1(r * .55)}" fill="none" stroke-linecap="round"/>`;
        }
        o += '</g>';
      }
      return o;
    }
    // A back-and-forth crayon scribble that covers the box. It colors the picture in.
    function scribblePath(bw, bh) {
      const sp = Math.max(bw, bh) / 13, pts = [];
      for (let i = 0, y = -sp; y < bh + sp * 2.5; i++, y += sp) {
        pts.push(i % 2 ? [bw + sp, y - sp * 1.6] : [-sp, y]);
        pts.push(i % 2 ? [-sp, y] : [bw + sp, y - sp * 1.6]);
      }
      return { d: 'M' + pts.map(p => p.map(n1).join(',')).join(' L'), w: sp * 1.55 };
    }
    // The jumbo pencil, drawn with its point at (0, 0) and its eraser up at (0, -len).
    function pencilSvg(len) {
      const w = len * .19, er = w * .21;
      let zig = '';
      for (let i = 0; i < 4; i++) { const a = -w / 2 + i * w / 4; zig += `L${n1(a + w / 8)},${n1(-len * .19)} L${n1(a + w / 4)},${n1(-len * .22)} `; }
      return `<g id="pRot"><g id="pBody">
        <path d="M0,0 L${n1(-w * .2)},${n1(-len * .08)} L${n1(w * .2)},${n1(-len * .08)} Z" fill="#3b3b4c"/>
        <path d="M${n1(-w * .2)},${n1(-len * .08)} L${n1(-w / 2)},${n1(-len * .22)} L${n1(w / 2)},${n1(-len * .22)} L${n1(w * .2)},${n1(-len * .08)} Z" fill="#f4cf9c"/>
        <path d="M${n1(-w / 2)},${n1(-len * .86)} L${n1(-w / 2)},${n1(-len * .22)} ${zig}L${n1(w / 2)},${n1(-len * .86)} Z" fill="#ffc83a"/>
        <rect x="${n1(-w / 6)}" y="${n1(-len * .86)}" width="${n1(w / 3)}" height="${n1(len * .62)}" fill="#ffdc6e"/>
        <rect x="${n1(w / 6)}" y="${n1(-len * .86)}" width="${n1(w / 3)}" height="${n1(len * .62)}" fill="#f0ad17"/>
        <rect x="${n1(-w * .53)}" y="${n1(-len * .935)}" width="${n1(w * 1.06)}" height="${n1(len * .08)}" rx="${n1(w * .08)}" fill="#c8cdd6"/>
        <path d="M${n1(-w * .53)},${n1(-len * .9)} H${n1(w * .53)} M${n1(-w * .53)},${n1(-len * .875)} H${n1(w * .53)}" stroke="#9aa1ad" stroke-width="${n1(Math.max(1, w * .04))}"/>
        <rect x="${n1(-w / 2)}" y="${n1(-len)}" width="${n1(w)}" height="${n1(len * .08)}" rx="${n1(w * .32)}" fill="#ff8fa3"/>
        <g><circle cx="${n1(-w * .25)}" cy="${n1(-len * .62)}" r="${n1(er)}" fill="#fff" stroke="#2b2a45" stroke-width="${n1(Math.max(.8, w * .045))}"/><circle id="pupL" cx="${n1(-w * .25)}" cy="${n1(-len * .62)}" r="${n1(er * .48)}" fill="#1d1b2b"/></g>
        <g><circle cx="${n1(w * .25)}" cy="${n1(-len * .62)}" r="${n1(er)}" fill="#fff" stroke="#2b2a45" stroke-width="${n1(Math.max(.8, w * .045))}"/><circle id="pupR" cx="${n1(w * .25)}" cy="${n1(-len * .62)}" r="${n1(er * .48)}" fill="#1d1b2b"/></g>
      </g></g>`;
    }

    // ---- Layout and building ----
    function layout(w, hh) {
      const g = G;
      g.w = w; g.h = hh;
      const m = Math.min(w, hh);
      g.rowH = Math.round(clamp(hh * .12, 18, 86));
      g.pad = Math.round(clamp(hh * .02, 2, 12));
      g.ring = hh >= 300 && w >= 300 ? clamp(hh * .02, 5, 13) : 0;
      g.top = g.ring ? g.ring * 3.1 : 0;
      g.lw = clamp(m * .022, 3, 22);
      g.bf = clamp(m * .062, 11, 54);
      g.br = g.bf * .82;
      g.dotR = Math.max(2.6, g.lw * .72);
      g.btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      g.gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      win.style.setProperty('--btn-bottom', Math.max(0, (g.rowH - g.btn) / 2) + 'px');
      row.style.top = (hh - g.rowH) + 'px'; row.style.height = g.rowH + 'px';
      build();
      drawStatic();
    }
    function build() {
      const g = G, P = PICS[kind], [bw, bh] = P.box, w = g.w, hh = g.h;
      const y0 = g.top + g.pad, y1 = hh - g.rowH - g.pad, mg = g.br + g.lw;
      const k = Math.max(.1, Math.min((w - 2 * mg) / bw, (y1 - y0 - 2 * mg) / bh));
      g.y0 = y0; g.y1 = y1;
      g.plen = clamp(Math.min(w, y1 - y0) * .3, 40, 230);
      paint(k, (w - bw * k) / 2, y0 + (y1 - y0 - bh * k) / 2);
      const N = S.goal;
      g.N = N; g.seg = g.L / N;
      placeDots();
    }
    // The page and the picture at scale k, with its box's corner at (ox, oy).
    function paint(k, ox, oy) {
      const g = G, P = PICS[kind], [bw, bh] = P.box, w = g.w, hh = g.h;
      g.k = k; g.ox = ox; g.oy = oy;
      const sw = g.lw * .5 / k, bdr = (g.lw * 2.4 + 8) / k, sc = scribblePath(bw, bh);
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      svg.innerHTML = `<defs><clipPath id="clipO"><path d="${P.d}"/></clipPath>
          <filter id="shadow" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="${f3((g.lw * .5 + 2) / k)}" stdDeviation="${f3((g.lw * .4 + 2) / k)}" flood-color="#000" flood-opacity=".3"/></filter></defs>
        <g id="paperG">${paperSvg()}</g>
        <g transform="translate(${n1(g.ox)} ${n1(g.oy)}) scale(${k.toFixed(4)})"><g id="peel"><g id="alive" class="${P.loop}">
          <g id="shape">
            <g id="border" filter="url(#shadow)" opacity="0"><path d="${P.d}" fill="#fff" stroke="#fff" stroke-width="${f3(bdr)}" stroke-linejoin="round"/>${P.stick ? P.stick(sw, bdr) : ''}</g>
            <path id="fill" d="${P.d}" fill="${P.fill}" opacity="0"/>
            <g id="scribble" clip-path="url(#clipO)" style="display:none"><path d="${sc.d}" fill="none" stroke="${P.fill}" stroke-width="${f3(sc.w)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></g>
            <g id="inside" clip-path="url(#clipO)" style="display:none">${P.inside(sw)}</g>
            <path id="line" d="${P.d}" fill="none" stroke="var(--ink)" stroke-width="${f3(g.lw / k)}" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
          <g id="extras" style="display:none">${P.extras(sw)}</g>
        </g></g></g>
        <g id="dots"></g><g id="pencil">${pencilSvg(g.plen)}</g><g id="badge"></g><g id="fx"></g>`;
      E = {};
      ['peel', 'alive', 'shape', 'border', 'fill', 'scribble', 'inside', 'line', 'extras', 'dots', 'pencil', 'pRot', 'pBody', 'pupL', 'pupR', 'badge', 'fx'].forEach(id => E[id] = svg.querySelector('#' + id));
      g.L = E.line.getTotalLength();
    }
    function placeDots() {
      const g = G, N = g.N, w = g.w, hh = g.h;
      // Dots, and which way is outside the picture at each one, for its number.
      const pts = [];
      for (let i = 0; i < N; i++) pts.push(pointAt(i * g.seg));
      const ring = [];
      for (let i = 0; i < 60; i++) ring.push(pointAt(i * g.L / 60));
      let area = 0;
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p.x * q.y - q.x * p.y; });
      const sgn = area > 0 ? 1 : -1;
      const spacing = g.seg * g.k;
      g.fsN = Math.min(spacing * .42, g.bf * .55);
      g.nums = g.fsN >= 11;
      // Each number takes the first spot beside its dot that is clear of the line, the dots, and the numbers before it.
      // A number with no clear spot is left off. The next dot always wears the big number.
      const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      const sq = (x, y, r) => [x - r, y - r, x + r, y + r];
      const solid = pts.map(p => sq(p.x, p.y, g.dotR + 1)), M = Math.max(120, N * 6);
      for (let j = 0; j < M; j++) { const q = pointAt(j * g.L / M); solid.push(sq(q.x, q.y, g.lw * .5)); }
      const placed = [];
      let o = '';
      pts.forEach((p, i) => {
        const a = pointAt(i * g.seg - .6), b = pointAt(i * g.seg + .6);
        let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const nx = sgn * ty, ny = -sgn * tx;
        p.lx = null;
        if (g.nums && i > 0) {
          const hw = g.fsN * .31 * String(i + 1).length + 1, hv = g.fsN * .4 + 1;
          for (const deg of [0, 40, -40, 80, -80, 130, -130, 180]) {
            const r = deg * Math.PI / 180, dx = nx * Math.cos(r) - ny * Math.sin(r), dy = nx * Math.sin(r) + ny * Math.cos(r);
            const off = g.dotR + 2 + g.fsN * .3 + hw * Math.abs(dx) + hv * Math.abs(dy);
            const x = p.x + dx * off, y = p.y + dy * off, bx = [x - hw, y - hv, x + hw, y + hv];
            if (bx[0] < 2 || bx[2] > w - 2 || bx[1] < g.top + 2 || bx[3] > hh - g.rowH) continue;
            if (solid.some((s, j) => j !== i && hit(bx, s)) || placed.some(s => hit(bx, s))) continue;
            p.lx = x; p.ly = y; placed.push(bx);
            break;
          }
        }
        o += `<circle class="dot" data-i="${i}" cx="${n1(p.x)}" cy="${n1(p.y)}" r="${n1(g.dotR)}" fill="var(--ink)"/>`;
        if (p.lx != null) o += `<text class="num" data-i="${i}" x="${n1(p.lx)}" y="${n1(p.ly)}" font-size="${n1(g.fsN)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--font)">${i + 1}</text>`;
      });
      E.dots.innerHTML = o;
      g.pts = pts;
      g.dotEls = [...E.dots.querySelectorAll('.dot')];
      g.numEls = []; E.dots.querySelectorAll('.num').forEach(el => g.numEls[+el.dataset.i] = el);
      g.next = -2; g.reached = -1;
    }
    function pointAt(sv) {
      const p = E.line.getPointAtLength(clamp(sv, 0, G.L));
      return { x: G.ox + p.x * G.k, y: G.oy + p.y * G.k };
    }

    // ---- The pencil ----
    const CANDS = [26, 14, 38, 2, 50, -10, 62, -22, 74, -34, 86, -46, 98, -58, 110, -70, 122, -82, 134, -94, 146, -106, 158, -118, 170, -130, 180];
    function pickAngle(x, y) {
      const len = G.plen, w = len * .19, W = G.w, H = G.h - G.rowH * .2;
      // The pencil leans away from the number that will be next where it stops, so it never rests under it.
      // Not when that number is right beside the stop.
      const ai = G.aim != null ? G.aim : G.next, nb = ai >= 0 && G.pts ? G.pts[ai] : null, stop = G.aim != null ? G.aimAt : { x, y };
      const keep = nb && Math.hypot(nb.x - stop.x, nb.y - stop.y) > G.br * 1.4 ? G.br * 1.3 + w * .5 : 0;
      const fits = (a, avoid) => {
        const r = a * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r), nx = -uy, ny = ux;
        // The whole pencil stays in the window.
        return [[1, .5], [1, -.5], [.62, .5], [.62, -.5], [.25, .5], [.25, -.5]].every(([u, v]) => {
          const px = x + ux * len * u + nx * w * v, py = y + uy * len * u + ny * w * v;
          return px >= 2 && px <= W - 2 && py >= 2 && py <= H;
        }) && (!avoid || [.3, .45, .6, .75, .9, 1].every(u => Math.hypot(x + ux * len * u - nb.x, y + uy * len * u - nb.y) > avoid));
      };
      for (const a of CANDS) if (fits(a, keep)) return a;
      if (keep) for (const a of CANDS) if (fits(a, 0)) return a;
      return 26;
    }
    function placePencil(p, wob = 0) {
      const len = G.plen, w = len * .19, target = pickAngle(p.x, p.y);
      if (paStatic || G.pa == null) G.pa = target; else G.pa += (target - G.pa) * .22;
      const a = G.pa + wob;
      E.pencil.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(a)})`);
      E.pRot.setAttribute('transform', `translate(0 ${n1(-len / 2)}) rotate(${n1(180 * eraseF)}) translate(0 ${n1(len / 2)})`);
      // The googly eyes look at the next dot.
      const nb = G.next >= 0 ? G.pts[G.next] : { x: G.ox + PICS[kind].box[0] * G.k / 2, y: G.oy + PICS[kind].box[1] * G.k / 2 };
      const th = (a + 180 * eraseF) * Math.PI / 180, r = a * Math.PI / 180;
      const cx = p.x + Math.sin(r) * len * .5, cy = p.y - Math.cos(r) * len * .5;
      let dx = nb.x - cx, dy = nb.y - cy; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const lx = dx * Math.cos(-th) - dy * Math.sin(-th), ly = dx * Math.sin(-th) + dy * Math.cos(-th), m = w * .21 * .45;
      E.pupL.setAttribute('transform', `translate(${n1(lx * m)} ${n1(ly * m)})`);
      E.pupR.setAttribute('transform', `translate(${n1(lx * m)} ${n1(ly * m)})`);
    }

    // ---- Drawing at a length along the outline ----
    // The dot that wears the big number when the line ends at sv: the one after, or dot 1 to close it, or none once closed.
    function nextAt(sv) {
      const c = sv / G.seg, eps = 1e-3;
      if (c >= G.N - eps) return -1;
      const j = Math.floor(c + eps) + 1;
      return j >= G.N ? 0 : j;
    }
    function pose(sv, f = eraseF, wob = 0, quiet = false) {
      drawS = clamp(sv, 0, G.L); eraseF = f;
      E.line.setAttribute('stroke-dasharray', `${f3(drawS)} ${f3(G.L + 10)}`);
      const c = drawS / G.seg, N = G.N, eps = 1e-3, next = nextAt(drawS);
      const reached = Math.min(N, Math.floor(c + eps));
      if (reached > G.reached && G.reached >= 0 && !quiet) for (let i = G.reached + 1; i <= reached; i++) popDot(i % N, i);
      G.reached = reached;
      if (next !== G.next) setBadge(next, !quiet);
      placePencil(pointAt(drawS), wob);
    }
    function syncDots() {
      const g = G, c = drawS / g.seg, nb = g.next >= 0 ? g.pts[g.next] : null;
      g.dotEls.forEach((el, i) => { el.style.display = i === g.next ? 'none' : ''; });
      g.numEls.forEach((el, i) => {
        if (!el) return;
        const p = g.pts[i], near = nb && Math.hypot(p.lx - nb.x, p.ly - nb.y) < g.br + g.fsN * .9;
        el.style.display = c < i - 1e-3 && i !== g.next && !near ? '' : 'none';
      });
    }
    function setBadge(i, pop) {
      G.next = i;
      syncDots();
      if (i < 0) { E.badge.innerHTML = ''; return; }
      const p = G.pts[i], r = G.br, fs = G.bf;
      let o;
      if (i === 0) {
        // Back to 1 closes the picture: a gold star.
        let d = '';
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .62 : r * 1.32; d += (k ? 'L' : 'M') + n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr); }
        o = `<path class="pulse" d="${d}Z" fill="none" stroke="var(--star)" stroke-width="${n1(Math.max(2, fs * .08))}"/>
          <path d="${d}Z" fill="var(--star)" stroke="var(--badge-ring)" stroke-width="${n1(Math.max(2, fs * .07))}" stroke-linejoin="round"/>
          <text class="btxt" y="${n1(fs * .06)}" font-size="${n1(fs)}" text-anchor="middle" dominant-baseline="central" fill="var(--star-text)" style="font-family:var(--font)">1</text>`;
      } else {
        o = `<circle class="pulse" r="${n1(r)}" fill="none" stroke="var(--badge)" stroke-width="${n1(Math.max(2, fs * .08))}"/>
          <circle r="${n1(r)}" fill="var(--badge)" stroke="var(--badge-ring)" stroke-width="${n1(Math.max(2, fs * .07))}"/>
          <text class="btxt" y="${n1(fs * .04)}" font-size="${n1(String(i + 1).length > 1 ? Math.max(11, fs * .9) : fs)}" text-anchor="middle" dominant-baseline="central" fill="#fff" style="font-family:var(--font)">${i + 1}</text>`;
      }
      E.badge.innerHTML = `<g id="nextBadge" transform="translate(${n1(p.x)} ${n1(p.y)})"><g class="bIn">${o}</g></g>`;
      if (pop && !S.rm) {
        const b = E.badge.querySelector('.bIn');
        b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center';
        b.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      }
    }
    function popDot(i, n) {
      const el = G.dotEls[i];
      pip(n);
      if (!el || S.rm) return;
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.2)', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      const p = G.pts[i], ringEl = C.s('circle', { cx: n1(p.x), cy: n1(p.y), r: n1(G.dotR * 2), fill: 'none', stroke: 'var(--badge)', 'stroke-width': n1(Math.max(1.5, G.lw * .3)) });
      E.fx.appendChild(ringEl);
      ringEl.style.transformBox = 'fill-box'; ringEl.style.transformOrigin = 'center';
      ringEl.animate([{ transform: 'scale(.6)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => ringEl.remove();
    }

    // ---- Static pictures ----
    function setAlive(on) {
      turn++;
      alive = on; naming = false;
      [E.peel, E.border, E.fill, E.inside, E.pBody, E.dots, E.badge, E.scribble].forEach(el => el && el.getAnimations({ subtree: true }).forEach(a => a.cancel()));
      E.fill.setAttribute('opacity', on ? '1' : '0');
      E.border.setAttribute('opacity', on ? '1' : '0');
      E.inside.style.display = on ? '' : 'none';
      E.extras.style.display = on ? '' : 'none';
      E.scribble.style.display = 'none';
      E.alive.classList.toggle('on', on);
      svg.classList.toggle('stuck', on);
      E.dots.style.display = on ? 'none' : '';
      E.badge.style.display = on ? 'none' : '';
      E.pencil.style.display = on ? 'none' : '';
      E.dots.style.opacity = ''; E.badge.style.opacity = '';
      E.fx.innerHTML = '';
    }
    function drawStatic() {
      cancelAnim();
      G.aim = null;
      const atGoal = S.count === S.goal;
      setAlive(atGoal);
      paStatic = true; G.reached = -1;
      pose(atGoal ? G.L : S.count * G.seg, 0, 0, true);
      paStatic = false;
      G.reached = Math.floor(drawS / G.seg + 1e-3);
      if (atGoal) E.line.removeAttribute('stroke-dasharray');
      syncLabel(false);
      if (atGoal) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    // One line, or two when that makes the words clearly bigger.
    function fitLabel(max) {
      label.classList.add('wrap');
      const two = C.fit(label, max, 9);
      label.classList.remove('wrap');
      const one = C.fit(label, max, 9);
      if (two <= one * 1.15) return one;
      label.classList.add('wrap');
      return C.fit(label, max, 9);
    }
    function syncLabel(pop) {
      const g = G, atGoal = alive && S.count === S.goal;
      const left = g.gap + g.btn + 8;
      const right = atGoal ? g.gap + Math.max(g.btn, C.againWidth()) + 10 : left;
      const max = Math.min(g.rowH * .74, 64), place = l => Object.assign(label.style, { left: l + 'px', width: Math.max(10, g.w - l - right) + 'px' });
      label.hidden = g.w - left - right < (atGoal ? 64 : 36);
      C.banner(false);
      const say = text => {
        label.textContent = text;
        place(left);
        if (label.hidden) return 0;
        // At the goal the words sit under the sticker when they fit there at full size, else beside New page.
        if (atGoal && right > left) { place(right); if (fitLabel(max) < max) place(left); }
        return fitLabel(max);
      };
      const name = t('dotToDot.say.' + kind);
      if (!atGoal) say(S.count === 0 ? t('dotToDot.guess') : t('of', { n: S.count, goal: S.goal }));
      else if (naming) say(name);
      // The reward. Too long for the row: the picture's name stays, and the shell's banner has the reward.
      else if (say(C.reward()) < 11) { say(name); C.banner(true); }
      label.classList.remove('pop');
      if (pop && !label.hidden && !S.rm) { void label.offsetWidth; label.classList.add('pop'); }
    }

    // ---- Sounds: scritch, a rising pip at each dot, an eraser, a peel, and a chime ----
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
    const pip = n => C.snd.tone({ f: NOTES[(n - 1) % NOTES.length] * (n > NOTES.length ? 2 : 1), type: 'triangle', dur: .16, vol: .05 });
    function scritch(dur = .45) { const n = Math.max(2, Math.round(dur / .08)); for (let i = 0; i < n; i++) C.snd.noise({ freq: i % 2 ? 3400 : 2600, q: 1.4, dur: .06, vol: .045, at: i * dur / n }); }
    function rub() { for (let i = 0; i < 5; i++) C.snd.noise({ freq: i % 2 ? 900 : 650, q: .8, dur: .08, vol: .05, at: .18 + i * .1 }); }
    const peelSnd = () => C.snd.noise({ freq: 1200, freq2: 5200, q: 1.1, dur: .32, vol: .05 });
    const chime = () => [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .1, vol: .05, dur: 1.4 }));

    // ---- Moving ----
    function cancelAnim() { if (anim) { anim.cancel(); anim = null; } }
    function travel(to, dur = 650) {
      cancelAnim();
      const from = drawS, f0 = eraseF;
      G.aim = nextAt(clamp(to, 0, G.L)); G.aimAt = pointAt(to);
      if (S.rm || Math.abs(to - from) < .01) { pose(to, 0); placeStatic(); return Promise.resolve(true); }
      anim = C.tween(dur, (e, k) => pose(from + (to - from) * e, f0 * (1 - Math.min(1, k * 4)), Math.sin(k * Math.PI * 8) * 4 * (1 - k)), C.ease.inOut);
      return anim;
    }
    function placeStatic() { paStatic = true; placePencil(pointAt(drawS)); paStatic = false; }
    // Back: the pencil flips to its eraser and rubs the last line out.
    function erase(to) {
      cancelAnim();
      const from = drawS, f0 = eraseF;
      G.aim = nextAt(clamp(to, 0, G.L)); G.aimAt = pointAt(to);
      if (S.rm) { pose(to, 0); placeStatic(); return Promise.resolve(true); }
      let lastCrumb = 0;
      anim = C.tween(900, (e, k) => {
        if (k < .25) pose(from, f0 + (1 - f0) * C.ease.inOut(k / .25));
        else if (k < .82) {
          const q = (k - .25) / .57;
          pose(from + (to - from) * C.ease.inOut(q), 1, Math.sin(q * Math.PI * 10) * 7);
          if (k - lastCrumb > .06) { lastCrumb = k; crumb(pointAt(drawS)); }
        } else pose(to, 1 - C.ease.inOut((k - .82) / .18));
      }, C.ease.lin);
      return anim;
    }
    function crumb(p) {
      const r = Math.max(1.5, G.lw * .32), el = C.s('circle', { cx: n1(p.x), cy: n1(p.y), r: n1(r), fill: 'var(--crumb)' });
      E.fx.appendChild(el);
      const dx = (Math.random() - .5) * G.lw * 6, dy = G.lw * (2 + Math.random() * 3);
      el.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px)`, opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.3,.6,.6,1)' }).onfinish = () => el.remove();
    }
    function sparkle(p) {
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, r = G.br * .5, d = G.br * (2 + (i % 3) * .5);
        const el = C.s('path', { d: `M0,${-r} Q${r * .15},${-r * .15} ${r},0 Q${r * .15},${r * .15} 0,${r} Q${-r * .15},${r * .15} ${-r},0 Q${-r * .15},${-r * .15} 0,${-r}Z`, fill: i % 2 ? 'var(--star)' : 'var(--badge)' });
        E.fx.appendChild(el);
        el.animate([{ transform: `translate(${n1(p.x)}px, ${n1(p.y)}px) scale(.2)`, opacity: 1 }, { transform: `translate(${n1(p.x + Math.cos(a) * d)}px, ${n1(p.y + Math.sin(a) * d)}px) scale(1)`, opacity: 0 }],
          { duration: 750, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => el.remove();
      }
    }

    // ---- The goal: close the shape, color it in, peel it off, and it comes alive ----
    async function finale() {
      const g = C.gen(), P = PICS[kind];
      C.busy(7100);
      cancelAnim();
      if (S.rm) { drawStatic(); chime(); P.snd(); C.showAgain(0); return; }
      const my = turn, stop = () => g !== C.gen() || my !== turn;
      syncLabel(false);
      scritch(.6);
      await travel(G.L, 720);
      if (stop()) return;
      E.line.removeAttribute('stroke-dasharray');
      sparkle(G.pts[0]);
      pip(G.N + 1);
      // The pencil takes a bow and spins away.
      C.snd.noise({ freq: 900, freq2: 3000, q: .8, dur: .3, vol: .04 });
      E.pBody.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-8%) rotate(-25deg)', offset: .3 }, { transform: 'translateY(-60%) rotate(380deg) scale(.15)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
      E.dots.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      E.badge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      await sleep(500);
      if (stop()) return;
      E.pencil.style.display = 'none';
      // Color it in with a crayon scribble.
      const sc = E.scribble.firstElementChild;
      E.scribble.style.display = '';
      scritch(1.1);
      await C.tween(1100, e => sc.setAttribute('stroke-dashoffset', String(1 - e)), C.ease.inOut);
      if (stop()) return;
      E.fill.setAttribute('opacity', '1');
      E.scribble.style.display = 'none';
      // The face and the rest pop in.
      E.inside.style.display = ''; E.extras.style.display = '';
      E.inside.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
      E.extras.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
      await sleep(240);
      if (stop()) return;
      // It peels off the page as a sticker. The outline turns sticker ink as the white edge comes in.
      svg.classList.add('stuck');
      E.border.setAttribute('opacity', '1');
      E.border.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
      E.peel.animate([{ transform: 'none' }, { transform: 'translateY(-5%) rotate(-5deg) scale(1.08)', offset: .4 }, { transform: 'translateY(1%) rotate(1.5deg) scale(.98)', offset: .75 }, { transform: 'none' }], { duration: 760, easing: 'ease-out' });
      peelSnd(); chime();
      await sleep(560);
      if (stop()) return;
      alive = true;
      E.alive.classList.add('on');
      E.dots.style.display = 'none'; E.badge.style.display = 'none';
      P.snd();
      naming = true; syncLabel(true);
      await sleep(1500);
      if (stop()) return;
      naming = false; syncLabel(true);
      C.showAgain(350);
    }
    function unGoal() {
      // Back from the goal: the sticker goes back to a drawing, and the eraser takes the last line.
      setAlive(false);
      paStatic = true; G.next = -2; G.reached = G.N; pose(G.L, 0, 0, true); paStatic = false;
      syncLabel(false);
      rub();
      C.busy(1000);
      erase(S.count * G.seg);
    }

    // ---- New page: the sketchbook page flips up and over ----
    function flipOut() {
      const html = svg.outerHTML.replace(/\sid="([^"]+)"/g, ' id="$1-o"').replace(/url\(#([^)]+)\)/g, 'url(#$1-o)');
      const ov = h('div', { class: 'flip', html });
      const r = ov.querySelector('#rings-o'); if (r) r.remove();
      // The page tears off below the spiral, so the binding stays put.
      const top = Math.round(G.top * .8);
      ov.style.top = top + 'px';
      Object.assign(ov.firstElementChild.style, { top: -top + 'px', height: `calc(100% + ${top}px)` });
      win.insertBefore(ov, row.nextSibling);
      C.snd.noise({ freq: 700, freq2: 2600, q: .6, dur: .45, vol: .05 });
      const a = S.rm
        ? ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 })
        : ov.animate([{ transform: 'perspective(1600px) rotateX(0deg)', opacity: 1 }, { transform: 'perspective(1600px) rotateX(70deg)', opacity: 1, offset: .7 }, { transform: 'perspective(1600px) rotateX(96deg)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.4,0,.6,.9)' });
      a.onfinish = a.oncancel = () => ov.remove();
      C.busy(S.rm ? 300 : 800);
    }

    return {
      round() { kind = C.pick('pic', KINDS); },
      layout,
      render(o) {
        if (o.reason === 'again') { flipOut(); build(); drawStatic(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { unGoal(); return; }
        syncLabel(false);
        if (o.dir > 0) { scritch(.45); travel(S.count * G.seg); C.busy(S.rm ? 50 : 700); }
        else { rub(); erase(S.count * G.seg); C.busy(S.rm ? 50 : 950); }
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && alive) {
          E.peel.animate([{ transform: 'none' }, { transform: 'translateY(-8%) scale(.97, 1.05)', offset: .4 }, { transform: 'translateY(1%) scale(1.04, .95)', offset: .75 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
          PICS[kind].snd();
        } else if (dir < 0 && !alive) {
          E.pBody.animate([0, -8, 8, -6, 6, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 420 });
          C.snd.tone({ f: 300, f2: 240, dur: .12, vol: .05 });
        }
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const pen = E.pencil && E.pencil.style.display !== 'none';
        return { kind, alive, drawn: G.L ? +(drawS / G.L).toFixed(4) : 0, next: G.next, dots: G.dotEls ? G.dotEls.length : 0,
          nums: G.numEls ? G.numEls.filter(el => el && el.style.display !== 'none').length : 0, lw: G.lw, bf: G.bf, pen, eraser: +eraseF.toFixed(2) };
      }
    };
  }
});
