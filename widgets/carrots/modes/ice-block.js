/*
 * Ice block.
 * A friend is frozen in a block of ice on a sunny meadow, in plain sight from the start. Each tap, the sun melts the
 * ice a little lower, the puddle grows, and a flower comes up. The friend thaws from the top down and wakes in stages:
 * its leaf, tuft, or antennas move, then its eyes open, then it chatters "Brrr!", then its arms wiggle free. One step
 * before the goal only its feet are stuck, and it says "One more!". At the goal the last ice melts into a pond, the
 * friend shakes dry, does its own trick, and puts on sunglasses. The finish line is in the row where the count was.
 */
Carrots.mode({
  key: 'ice-block',
  again: 'iceBlock.newFriend',
  css: `
    /* ---- Ice block ---- */
    :root {
      --sky-1: #7cc8f5; --sky-2: #fdf1c7; --sun-1: #fff6b0; --sun-2: #ffc22e; --sun-glow: #ffe27a; --sun-face: #9a4f06; --sun-cheek: #ff8f6b;
      --beam: #fff1a6; --cloud: #ffffff; --star: #fff7d6;
      --hill: #a6dc7c; --grass-1: #86d35f; --grass-2: #5cb83e; --grass-edge: #bdf09a; --tuft: #4a9f30; --stem: #3f9a2c;
      --ice-a: #effbff; --ice-ao: .5; --ice-b: #8fd2f2; --ice-bo: .72; --ice-edge: #ffffff; --ice-rim: rgba(255, 255, 255, .6); --ice-run: rgba(255, 255, 255, .55);
      --water-1: #a8e2ff; --water-2: #5fb9ea; --water-hi: rgba(255, 255, 255, .8);
      --ink: #1b4a12; --bubble-bg: #ffffff; --bubble-fg: #262626; --bubble-edge: rgba(0, 0, 0, .16); --bubble-ring: rgba(0, 0, 0, .06);
    }
    :root[data-dark="1"] {
      --sky-1: #0d1838; --sky-2: #5b3b5f; --sun-1: #ffd896; --sun-2: #ff8f3c; --sun-glow: #ff9a52; --sun-face: #6e2a08; --sun-cheek: #ff6a5a;
      --beam: #ffc27a; --cloud: #3a3f66; --star: #fff3c9;
      --hill: #24493a; --grass-1: #2a6440; --grass-2: #173f29; --grass-edge: #3f8a5c; --tuft: #1d5233; --stem: #2f7d45;
      --ice-a: #d9f3ff; --ice-ao: .4; --ice-b: #6fb6e6; --ice-bo: .62; --ice-edge: #e6f7ff; --ice-rim: rgba(230, 247, 255, .45); --ice-run: rgba(230, 247, 255, .42);
      --water-1: #3f86b8; --water-2: #22557f; --water-hi: rgba(210, 240, 255, .55);
      --ink: #eaf8e0; --bubble-bg: #2c3142; --bubble-fg: #f7f7f7; --bubble-edge: rgba(0, 0, 0, .3); --bubble-ring: rgba(255, 255, 255, .3);
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2)); }
    #art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count[hidden], #say[hidden] { display: none; }
    #say {
      position: absolute; box-sizing: border-box; white-space: nowrap; text-align: center; overflow: hidden; pointer-events: none;
      font-weight: 800; color: var(--bubble-fg); background: var(--bubble-bg); border-radius: 999px; letter-spacing: -.01em;
      box-shadow: 0 0 0 2px var(--bubble-ring), 0 3px 0 var(--bubble-edge), 0 6px 16px rgba(0, 0, 0, .12);
    }
    #say.pop { animation: sayIn .45s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes sayIn { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
    #tail { fill: var(--bubble-bg); }
  
    [data-dark="1"] .cloud, :root:not([data-dark="1"]) .star { display: none; }
    .cloud { animation: drift 16s ease-in-out infinite alternate; }
    @keyframes drift { from { transform: translateX(-10px); } to { transform: translateX(10px); } }
    .star { animation: tw 3.2s ease-in-out infinite; }
    @keyframes tw { 50% { opacity: .3; } }
    #rays { transform-box: fill-box; transform-origin: center; animation: spin 50s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    #sun, .flw > g { transform-box: fill-box; transform-origin: center; }
    .flw > g { transform-origin: 50% 100%; }
    #sun .sgrin, #sun.grin .ssmile { display: none; }
    #sun.grin .sgrin { display: inline; }
    .spk4 { transform-box: fill-box; transform-origin: center; animation: twinkle 2.6s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.4); opacity: .3; } 50% { transform: scale(1); opacity: 1; } }
  
    /* The friend: frozen parts sleep, free parts move. */
    #friend .eo, #friend .m-brr, #friend .m-happy, #friend .shades, #friend .sac, #friend .fbub, #friend .bglow { display: none; }
    #friend.measure .m-brr { display: inline; }
    #friend.f-eyes .eo { display: inline; }
    #friend.f-eyes .es { display: none; }
    #friend.f-mouth .m-sleep { display: none; }
    #friend.f-mouth:not(.f-awake) .m-brr { display: inline; }
    #friend.f-awake .m-happy, #friend.f-awake .fbub { display: inline; }
    #friend.f-awake:not(.no-shades) .shades { display: inline; }
    #friend.f-top .bglow { display: inline; }
    #friend .bulb { fill: #cfc79c; }
    #friend.f-top .bulb { fill: #ffe14d; animation: bulb 1s steps(2) infinite; }
    @keyframes bulb { 50% { opacity: .6; } }
    #friend .eye { transform-box: fill-box; transform-origin: center; animation: blink 4.4s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    #friend.f-top .top { animation: boing 1.1s ease-in-out infinite alternate; }
    @keyframes boing { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
    #friend.f-mouth:not(.f-awake) .m-brr { animation: chatter .09s steps(2) infinite alternate; }
    @keyframes chatter { from { transform: translate(-1.3px, 0); } to { transform: translate(1.3px, .7px); } }
    #friend.f-arms:not(.f-awake) .arm { animation: wig .5s ease-in-out infinite alternate; }
    #friend.f-arms:not(.f-awake) .arm.r { animation-direction: alternate-reverse; }
    @keyframes wig { from { transform: rotate(-10deg); } to { transform: rotate(10deg); } }
    #friend.f-awake .arm.r { animation: wave .55s ease-in-out infinite alternate; }
    @keyframes wave { from { transform: rotate(10deg); } to { transform: rotate(-24deg); } }
    #friend .fbub circle { animation: rise 2.2s ease-in infinite; }
    #friend .fbub circle:nth-child(2) { animation-delay: .7s; }
    #friend .fbub circle:nth-child(3) { animation-delay: 1.4s; }
    @keyframes rise { from { transform: translateY(0); opacity: .9; } to { transform: translateY(-34px); opacity: 0; } }
    #fwrap { transform-box: fill-box; transform-origin: 50% 100%; }
    #fidle { transform-box: fill-box; transform-origin: 50% 100%; }
    #fidle.tug { animation: tug .8s ease-in-out infinite alternate; }
    @keyframes tug { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
    #fidle.on { animation: breathe 1.6s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.025, .975); } }
    #fidle.bob { animation: bob 1.5s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translateY(-4px); } to { transform: translateY(4px); } }
    #friend .sac, #friend .shades { transform-box: fill-box; transform-origin: 50% 0; }
    #ring { animation: ringP 1.4s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; }
    @keyframes ringP { from { transform: scale(.9); opacity: .7; } to { transform: scale(1.06); opacity: 1; } }
    .wake { fill: none; stroke: var(--water-hi); stroke-width: 2.5; stroke-linecap: round; }
    body.rm #art *, body.rm #fidle { animation: none !important; }
    body.rm #friend .fbub { display: none; }
  `,
  html: `
    <svg id="art" aria-hidden="true">
      <defs>
        <linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--grass-1)"/><stop offset="1" style="stop-color:var(--grass-2)"/></linearGradient>
        <radialGradient id="sunG" cx="40%" cy="36%" r="72%"><stop offset="0" style="stop-color:var(--sun-1)"/><stop offset="1" style="stop-color:var(--sun-2)"/></radialGradient>
        <radialGradient id="sunGlow"><stop offset="0" style="stop-color:var(--sun-glow);stop-opacity:.85"/><stop offset="1" style="stop-color:var(--sun-glow);stop-opacity:0"/></radialGradient>
        <linearGradient id="beamG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--beam);stop-opacity:.95"/><stop offset="1" style="stop-color:var(--beam);stop-opacity:.2"/></linearGradient>
        <linearGradient id="iceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ice-a);stop-opacity:var(--ice-ao)"/><stop offset="1" style="stop-color:var(--ice-b);stop-opacity:var(--ice-bo)"/></linearGradient>
        <linearGradient id="frostG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
        <radialGradient id="waterG" cx="50%" cy="38%" r="62%"><stop offset="0" style="stop-color:var(--water-1)"/><stop offset="1" style="stop-color:var(--water-2)"/></radialGradient>
        <radialGradient id="warmG"><stop offset="0" style="stop-color:var(--beam);stop-opacity:.9"/><stop offset="1" style="stop-color:var(--beam);stop-opacity:0"/></radialGradient>
        <radialGradient id="ringG"><stop offset="0" stop-color="#7ef9ff" stop-opacity="0"/><stop offset=".65" stop-color="#7ef9ff" stop-opacity=".25"/><stop offset="1" stop-color="#7ef9ff" stop-opacity=".9"/></radialGradient>
        <clipPath id="iceClip"><path id="iceClipP"/></clipPath>
        <clipPath id="waterClip"><rect x="-900" y="-1800" width="1800" height="1808"/></clipPath>
      </defs>
      <g id="sky"></g>
      <g id="sunL"></g>
      <g id="beamL"></g>
      <g id="land"></g>
      <g id="flowers"></g>
      <g id="stage">
        <g id="pondG"><ellipse id="pond" fill="url(#waterG)" style="stroke:var(--water-2)" stroke-width="1.5"/><ellipse id="pondHi" style="fill:var(--water-hi)"/><g id="ripples"></g></g>
        <ellipse id="ring" cx="0" cy="2" rx="46" ry="9" fill="url(#ringG)" style="display:none"/>
        <path id="wakeB" class="wake" style="display:none"/>
        <g id="fclip" clip-path="url(#waterClip)"><g id="fbase"><g id="fwrap"><g id="fidle"><g id="friend"></g></g></g></g></g>
        <path id="wakeF" class="wake" style="display:none"/>
        <g id="ice">
          <path id="iceBody" fill="url(#iceG)"/>
          <g clip-path="url(#iceClip)">
            <rect id="iceFrost" x="-100" width="200" fill="url(#frostG)"/>
            <g id="iceSpk"></g>
            <path id="iceGloss" fill="#fff" opacity=".5"/>
            <path id="iceRuns" style="fill:var(--ice-run)"/>
            <path id="iceRim" fill="none" style="stroke:var(--ice-rim)" stroke-width="9"/>
          </g>
          <path id="iceEdge" fill="none" style="stroke:var(--ice-edge)" stroke-width="2.4" stroke-linejoin="round"/>
          <ellipse id="iceWarm" fill="url(#warmG)" opacity="0"/>
        </g>
        <g id="steam"></g>
        <g id="drops"></g>
      </g>
      <g id="fx"><path id="tail" style="display:none"/></g>
    </svg>
    <div id="say" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep, tween, ease } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), art = $('art'), say = $('say'), row = $('row'), count = $('count');
    const stage = $('stage'), friend = $('friend'), fbase = $('fbase'), fwrap = $('fwrap'), fidle = $('fidle');
    const IB = 6, HF = 190, HMIN = 26, PMAX = 150, RYK = .13, RX0 = 92, RX1 = 138, RYR = PMAX * RYK * .8;
    const PARTS = ['top', 'eyes', 'mouth', 'arms'];
    const f1 = v => Math.round(v * 10) / 10;
    const mirror = x => x + `<g transform="scale(-1 1)">${x}</g>`;

    // ---- Faces ----
    const eyeO = (x, y, k = 1) => `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${f1(7.2 * k)}" ry="${f1(8.8 * k)}" fill="#1d1b2b"/><circle cx="${f1(x + 2.6 * k)}" cy="${f1(y - 3.4 * k)}" r="${f1(2.8 * k)}" fill="#fff"/><circle cx="${f1(x - 2 * k)}" cy="${f1(y + 3 * k)}" r="${f1(1.3 * k)}" fill="#fff"/></g>`;
    const eyeS = (x, y, k = 1, c = '#1d1b2b') => `<path d="M${f1(x - 7.5 * k)},${y} Q${x},${f1(y + 6.5 * k)} ${f1(x + 7.5 * k)},${y}" stroke="${c}" stroke-width="${f1(3 * k)}" fill="none" stroke-linecap="round"/>`;
    const cheeks = (dx, y, c = '#ff8fa8', op = .55) => mirror(`<ellipse cx="${-dx}" cy="${y}" rx="8" ry="5.5" fill="${c}" opacity="${op}"/>`);
    const shades = (pts, r) => {
      let o = '<g class="shades">';
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        o += `<path d="M${f1(a[0] + r * .8)},${f1(a[1] - r * .3)} Q${f1((a[0] + b[0]) / 2)},${f1(Math.min(a[1], b[1]) - r * .7)} ${f1(b[0] - r * .8)},${f1(b[1] - r * .3)}" stroke="#15151f" stroke-width="${f1(r * .3)}" fill="none" stroke-linecap="round"/>`;
      }
      pts.forEach(([x, y]) => {
        o += `<path d="M${f1(x - r * 1.08)},${f1(y - r * .55)} L${f1(x + r * 1.08)},${f1(y - r * .55)} Q${f1(x + r * 1.1)},${f1(y + r * 1.05)} ${x},${f1(y + r * .92)} Q${f1(x - r * 1.1)},${f1(y + r * 1.05)} ${f1(x - r * 1.08)},${f1(y - r * .55)}Z" fill="#15151f"/>` +
          `<path d="M${f1(x - r * .7)},${f1(y - r * .3)} L${f1(x - r * .15)},${f1(y - r * .3)} L${f1(x - r * .55)},${f1(y + r * .35)}Z" fill="#fff" opacity=".6"/>`;
      });
      return o + '</g>';
    };

    // ---- The friends. Each stands with its feet at y = 0 and fits inside the ice (top at y = -190). ----
    // Parts carry p-top, p-eyes, p-mouth, p-arms: a part wakes when the ice drops below it.
    const FR = {
      frog: { restDy: 0, wake: 66, art: () => {
        const G1 = '#6cc74f', G2 = '#58b03d', G3 = '#2f6b22';
        const arm = sg => `<g class="arm ${sg < 0 ? 'l' : 'r'} p-arms" data-ox="${44 * sg}" data-oy="-84"><path d="M${44 * sg},-84 Q${60 * sg},-82 ${66 * sg},-94" stroke="${G1}" stroke-width="11" fill="none" stroke-linecap="round"/><g fill="${G1}" stroke="${G2}" stroke-width="1.6"><circle cx="${72 * sg}" cy="-101" r="4.2"/><circle cx="${66 * sg}" cy="-104" r="4.2"/><circle cx="${60 * sg}" cy="-102" r="4.2"/><circle cx="${66 * sg}" cy="-97" r="7"/></g></g>`;
        return mirror(`<ellipse cx="-50" cy="-24" rx="24" ry="20" fill="${G2}"/>`) +
          `<ellipse cx="0" cy="-48" rx="54" ry="46" fill="${G1}"/><ellipse cx="0" cy="-40" rx="36" ry="32" fill="#e2f7b8"/>` +
          mirror(`<path d="M-44,-5 C-52,-7 -60,-3 -62,2 L-26,2 C-28,-3 -36,-7 -44,-5Z" fill="${G2}"/><circle cx="-60" cy="1.5" r="3.6" fill="${G2}"/><circle cx="-46" cy="2.5" r="3.6" fill="${G2}"/><circle cx="-32" cy="2" r="3.6" fill="${G2}"/>`) +
          `<ellipse class="p-head" cx="0" cy="-108" rx="62" ry="38" fill="${G1}"/>` + mirror(`<circle cx="-30" cy="-140" r="20" fill="${G1}"/>`) +
          arm(-1) + arm(1) +
          `<g class="top" data-ox="0" data-oy="-146"><path d="M0,-146 C-1,-156 -3,-164 -2,-170" stroke="${G3}" stroke-width="3" fill="none" stroke-linecap="round"/><g class="p-top"><path d="M-2,-168 C8,-182 28,-180 31,-168 C20,-162 6,-162 -2,-168Z" fill="#9be06a" stroke="${G3}" stroke-width="2" stroke-linejoin="round"/><path d="M3,-168 C11,-171 20,-171 27,-169" stroke="${G3}" stroke-width="1.3" fill="none"/></g></g>` +
          `<g class="p-eyes">${mirror('<circle cx="-30" cy="-140" r="14" fill="#fff"/>')}<g class="es">${mirror(`<circle cx="-30" cy="-140" r="14.6" fill="${G2}"/>` + eyeS(-30, -138, 1.25, G3))}</g><g class="eo">${eyeO(-30, -139, 1.05) + eyeO(30, -139, 1.05)}</g></g>` +
          cheeks(42, -95, '#ff9fb8', .85) +
          `<g class="p-mouth"><path class="m-sleep" d="M-20,-106 Q0,-99 20,-106" stroke="${G3}" stroke-width="3.2" fill="none" stroke-linecap="round"/>` +
          `<path class="m-brr" d="M-21,-105 L-15,-109 L-9,-103 L-3,-109 L3,-103 L9,-109 L15,-103 L21,-105" stroke="${G3}" stroke-width="3" fill="#fff" stroke-linejoin="round" stroke-linecap="round"/>` +
          `<g class="m-happy"><path d="M-28,-107 Q0,-76 28,-107 Q0,-97 -28,-107Z" fill="${G3}"/><path d="M-12,-92 Q0,-83 12,-92 Q0,-97 -12,-92Z" fill="#ff8fa3"/></g></g>` +
          `<ellipse class="sac" cx="0" cy="-70" rx="24" ry="19" fill="#f6f1b0" stroke="${G2}" stroke-width="2"/>` +
          shades([[-30, -140], [30, -140]], 15);
      } },
      dodo: { restDy: 0, wake: 42, art: () => {
        const B1 = '#8ea4bb', B2 = '#73899f', B3 = '#3d4a5a', BEAK = '#ead27a', HOOK = '#5c4a22', LEG = '#f2b23c';
        const wing = sg => `<g class="arm ${sg < 0 ? 'l' : 'r'} p-arms" data-ox="${50 * sg}" data-oy="-88"><path d="M${50 * sg},-95 C${66 * sg},-97 ${77 * sg},-87 ${73 * sg},-78 C${66 * sg},-80 ${58 * sg},-83 ${50 * sg},-83Z" fill="${B2}"/><path d="M${60 * sg},-89 l${8 * sg},4 M${58 * sg},-85 l${8 * sg},3" stroke="${B3}" stroke-width="1.6" opacity=".45"/></g>`;
        return `<g fill="#f4f1ea" stroke="#d9d3c4" stroke-width="1.5"><path d="M40,-40 C52,-62 70,-58 66,-46 C62,-38 52,-38 40,-40Z"/><path d="M40,-34 C58,-44 74,-32 64,-24 C56,-20 48,-26 40,-34Z"/><path d="M38,-46 C42,-70 58,-74 58,-62 C56,-52 48,-48 38,-46Z"/></g>` +
          mirror(`<path d="M-18,-26 L-20,-7" stroke="${LEG}" stroke-width="9" stroke-linecap="round"/><path d="M-20,-4 l-12,6 M-20,-4 l0,8 M-20,-4 l11,6" stroke="${LEG}" stroke-width="5" stroke-linecap="round"/>`) +
          `<path d="M0,-118 C-42,-118 -62,-74 -60,-44 C-58,-14 -34,-6 0,-6 C34,-6 58,-14 60,-44 C62,-74 42,-118 0,-118Z" fill="${B1}"/><ellipse cx="0" cy="-42" rx="36" ry="30" fill="#cdd9e4"/>` +
          wing(-1) + wing(1) +
          `<circle class="p-head" cx="0" cy="-130" r="34" fill="${B1}"/>` +
          `<g class="top" data-ox="0" data-oy="-160"><g class="p-top"><path d="M-2,-161 C-14,-168 -12,-182 -2,-178 M2,-161 C4,-174 14,-182 16,-172 M0,-161 C-4,-172 2,-184 6,-180" stroke="${B2}" stroke-width="4" fill="none" stroke-linecap="round"/></g></g>` +
          `<g class="p-eyes"><g class="es">${eyeS(-20, -141, .95, B3) + eyeS(20, -141, .95, B3)}</g><g class="eo">${eyeO(-20, -142, .88) + eyeO(20, -142, .88)}</g></g>` +
          cheeks(27, -121) +
          `<g class="p-mouth"><path d="M-12,-128 C-12,-136 12,-136 12,-128 C14,-116 10,-108 3,-104 C1,-108 -3,-110 -7,-111 C-12,-114 -13,-120 -12,-128Z" fill="${BEAK}"/>` +
          `<path d="M3,-104 C6,-106 9,-110 9,-115 C7,-111 5,-108 0,-108Z" fill="${HOOK}"/><circle cx="-4" cy="-127" r="1.5" fill="${HOOK}"/><circle cx="4" cy="-127" r="1.5" fill="${HOOK}"/>` +
          `<path class="m-sleep" d="M-10,-112 C-6,-110 -2,-108 1,-107" stroke="#b39a45" stroke-width="2" fill="none" stroke-linecap="round"/>` +
          `<path class="m-brr" d="M-10,-112 C-7,-106 -2,-104 2,-105 C-1,-108 -5,-110 -10,-112Z" fill="#c9ad4c"/>` +
          `<g class="m-happy"><path d="M-10,-112 C-9,-100 3,-97 7,-104 C2,-105 -4,-108 -10,-112Z" fill="#c4475e"/></g></g>` +
          shades([[-20, -142], [20, -142]], 11.5);
      } },
      alien: { restDy: -12, wake: 0, art: () => {
        const A1 = '#b48cff', A2 = '#9a6ef0', A3 = '#4b2a8f';
        const arm = sg => `<g class="arm ${sg < 0 ? 'l' : 'r'} p-arms" data-ox="${30 * sg}" data-oy="-70"><path d="M${30 * sg},-70 Q${50 * sg},-72 ${58 * sg},-88" stroke="${A1}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="${59 * sg}" cy="-93" r="7" fill="${A1}"/><circle cx="${66 * sg}" cy="-97" r="3.4" fill="${A1}"/><circle cx="${59 * sg}" cy="-101" r="3.4" fill="${A1}"/><circle cx="${52 * sg}" cy="-98" r="3.4" fill="${A1}"/></g>`;
        return mirror(`<path d="M-14,-22 L-16,-7" stroke="${A2}" stroke-width="9" stroke-linecap="round"/><ellipse cx="-18" cy="-2" rx="12" ry="6" fill="${A2}"/>`) +
          `<ellipse cx="0" cy="-44" rx="32" ry="30" fill="${A1}"/><circle cx="0" cy="-40" r="14" fill="#e6dbff"/><path d="M0,-46 C-5,-52 -11,-44 0,-34 C11,-44 5,-52 0,-46Z" fill="#ff7bb0"/>` +
          arm(-1) + arm(1) +
          `<g class="top" data-ox="0" data-oy="-154"><path d="M-12,-154 Q-15,-162 -22,-166 M12,-154 Q15,-162 22,-166" stroke="${A2}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
          `<circle class="bglow" cx="-23" cy="-170" r="10" fill="#ffe14d" opacity=".35"/><circle class="bglow" cx="23" cy="-170" r="10" fill="#ffe14d" opacity=".35"/>` +
          `<g class="p-top"><circle class="bulb" cx="-23" cy="-170" r="6.5"/><circle class="bulb" cx="23" cy="-170" r="6.5"/></g></g>` +
          `<ellipse class="p-head" cx="0" cy="-112" rx="56" ry="44" fill="${A1}"/>` +
          `<g fill="${A2}" opacity=".55"><circle cx="-36" cy="-140" r="4"/><circle cx="40" cy="-136" r="3"/><circle cx="-44" cy="-104" r="2.6"/></g>` +
          `<g class="p-eyes"><g class="es">${eyeS(-26, -131, 1.05, A3) + eyeS(0, -139, 1.05, A3) + eyeS(26, -131, 1.05, A3)}</g><g class="eo">${eyeO(-26, -132) + eyeO(0, -140) + eyeO(26, -132)}</g></g>` +
          cheeks(40, -110) +
          `<g class="p-mouth"><path class="m-sleep" d="M-10,-106 Q0,-102 10,-106" stroke="${A3}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
          `<path class="m-brr" d="M-13,-105 L-8,-108 L-3,-103 L2,-108 L7,-103 L13,-106" stroke="${A3}" stroke-width="2.8" fill="#fff" stroke-linejoin="round" stroke-linecap="round"/>` +
          `<g class="m-happy"><path d="M-20,-108 Q0,-84 20,-108 Q0,-100 -20,-108Z" fill="${A3}"/><rect x="-5" y="-104" width="6" height="5" rx="1" fill="#fff"/></g></g>` +
          shades([[-26, -132], [0, -140], [26, -132]], 10.5);
      } },
      fish: { restDy: 50, wake: 46, art: () => {
        const O1 = '#ff9a2e', O2 = '#ff7a1a', O3 = '#b9470a', LIP = '#ff5c7a';
        const fin = sg => `<g class="arm ${sg < 0 ? 'l' : 'r'} p-arms" data-ox="${44 * sg}" data-oy="-94"><path d="M${44 * sg},-100 C${58 * sg},-104 ${70 * sg},-96 ${70 * sg},-86 C${62 * sg},-88 ${52 * sg},-88 ${44 * sg},-88Z" fill="${O2}"/><path d="M${50 * sg},-96 L${64 * sg},-92 M${50 * sg},-91 L${62 * sg},-89" stroke="${O3}" stroke-width="1.4" opacity=".4"/></g>`;
        return `<path d="M0,-36 C-12,-22 -34,-8 -40,4 C-22,2 -8,-2 0,-10 C8,-2 22,2 40,4 C34,-8 12,-22 0,-36Z" fill="${O2}"/><path d="M-6,-14 L-22,0 M6,-14 L22,0 M0,-14 L0,-2" stroke="${O3}" stroke-width="1.5" opacity=".35"/>` +
          fin(-1) + fin(1) +
          `<ellipse class="p-head" cx="0" cy="-98" rx="47" ry="66" fill="${O1}"/><ellipse cx="0" cy="-74" rx="30" ry="38" fill="#ffd391"/>` +
          `<g fill="none" stroke="${O2}" stroke-width="2" opacity=".55"><path d="M-30,-82 q6,6 12,0 M-30,-66 q6,6 12,0 M18,-82 q6,6 12,0 M18,-66 q6,6 12,0"/></g>` +
          `<g class="top" data-ox="0" data-oy="-162"><g class="p-top"><path d="M-16,-160 C-14,-177 4,-186 18,-179 C10,-171 12,-164 16,-158Z" fill="${O2}"/><path d="M-6,-164 L2,-176 M4,-162 L10,-174" stroke="${O3}" stroke-width="1.5" opacity=".4"/></g></g>` +
          `<g class="p-eyes">${mirror('<circle cx="-19" cy="-136" r="12.5" fill="#fff"/>')}<g class="es">${mirror(`<circle cx="-19" cy="-136" r="13" fill="${O2}"/>` + eyeS(-19, -134, 1.15, O3))}</g><g class="eo">${eyeO(-19, -135) + eyeO(19, -135)}</g></g>` +
          cheeks(33, -113) +
          `<g class="p-mouth"><g class="m-sleep"><ellipse cx="0" cy="-111" rx="8" ry="4.5" fill="${LIP}"/><path d="M-6,-111 L6,-111" stroke="#c23a5a" stroke-width="1.6"/></g>` +
          `<g class="m-brr"><ellipse cx="0" cy="-111" rx="8.5" ry="5" fill="${LIP}"/><path d="M-6,-111 L-3,-113 L0,-109 L3,-113 L6,-111" stroke="#fff" stroke-width="1.8" fill="none" stroke-linejoin="round"/></g>` +
          `<g class="m-happy"><ellipse cx="0" cy="-110" rx="10" ry="8.5" fill="${LIP}"/><ellipse cx="0" cy="-110" rx="5.5" ry="4.8" fill="#7a1631"/></g></g>` +
          `<g class="fbub" fill="none" stroke="#fff" stroke-width="2"><circle cx="40" cy="-112" r="4"/><circle cx="46" cy="-118" r="3"/><circle cx="38" cy="-122" r="2.4"/></g>` +
          shades([[-19, -136], [19, -136]], 13.5);
      } }
    };
    const KINDS = Object.keys(FR);

    // ---- State ----
    let kind = 'frog', built = false;
    let G = { W: 0, H: 0 }, L = {}, HEAD = { x0: -60, x1: 60, y0: -160 }, MOUTH = [0, -105];
    let shownH = HF, shownRx = RX0, nShown = 0, awake = false, flowerN = 0, tw = null, run = 0;

    const targetH = c => c >= S.goal ? 0 : HMIN + (HF - HMIN) * (1 - c / Math.max(1, S.goal - 1));
    const pondRx = c => c >= S.goal ? G.pondMax : Math.min(G.pondMax, RX0 + (RX1 - RX0) * c / Math.max(1, S.goal - 1));
    const flowersFor = c => c >= S.goal ? flowerN : Math.round(flowerN * c / S.goal);
    const freeParts = hh => { const o = {}; PARTS.forEach(p => { o[p] = L[p] > 0 && hh <= L[p] - 3; }); return o; };

    // ---- Building the friend, and measuring where its parts are ----
    function buildFriend() {
      friend.innerHTML = FR[kind].art();
      friend.setAttribute('class', 'measure');
      L = {};
      PARTS.forEach(p => {
        let bottom = -Infinity;
        friend.querySelectorAll('.p-' + p).forEach(e => { const b = e.getBBox(); bottom = Math.max(bottom, b.y + b.height); });
        L[p] = bottom > -Infinity ? -bottom : -1;
      });
      const hb = friend.querySelector('.p-head').getBBox();
      let top = hb.y;
      friend.querySelectorAll('.p-top, .p-eyes').forEach(e => { top = Math.min(top, e.getBBox().y); });
      HEAD = { x0: hb.x, x1: hb.x + hb.width, y0: top };
      const mb = friend.querySelector('.p-mouth').getBBox();
      MOUTH = [mb.x + mb.width / 2, mb.y + mb.height / 2];
      friend.setAttribute('class', '');
      friend.querySelectorAll('[data-ox]').forEach(e => {
        const b = e.getBBox();
        e.style.transformBox = 'fill-box';
        e.style.transformOrigin = `${f1(+e.dataset.ox - b.x)}px ${f1(+e.dataset.oy - b.y)}px`;
      });
      built = true;
    }
    function setFlags(hh, isAwake) {
      const fp = freeParts(hh);
      PARTS.forEach(p => friend.classList.toggle('f-' + p, isAwake || fp[p]));
      friend.classList.toggle('f-awake', isAwake);
      const tug = !isAwake && S.count === S.goal - 1 && S.count > 0;
      fidle.setAttribute('class', isAwake ? (FR[kind].restDy ? 'bob' : 'on') : tug ? 'tug' : '');
    }

    // ---- The ice ----
    function iceGeom(hh) {
      const k = 1 - hh / HF;
      return { k, w: 136 + 34 * Math.pow(Math.max(0, hh) / HF, .55), r: Math.min(hh / 2, 12 + 22 * k), amp: Math.min(hh / 6, 1.2 + 4.5 * k) };
    }
    function icePath(hh, g) {
      const { w, r, amp } = g, x0 = -w / 2, x1 = w / 2, top = -hh, rb = Math.min(5, hh / 3), n = 5, span = w - 2 * r;
      let d = `M${f1(x0 + rb)},${IB} Q${f1(x0)},${IB} ${f1(x0)},${f1(IB - rb)} L${f1(x0)},${f1(top + r)} Q${f1(x0)},${f1(top)} ${f1(x0 + r)},${f1(top)}`;
      for (let i = 1; i <= n; i++) d += ` Q${f1(x0 + r + span * (i - .5) / n)},${f1(top + (i % 2 ? amp : -amp * .7))} ${f1(x0 + r + span * i / n)},${f1(top)}`;
      return d + ` Q${f1(x1)},${f1(top)} ${f1(x1)},${f1(top + r)} L${f1(x1)},${f1(IB - rb)} Q${f1(x1)},${IB} ${f1(x1 - rb)},${IB} Z`;
    }
    function drawIce(hh) {
      const ice = $('ice');
      if (hh < 1) { ice.style.display = 'none'; return; }
      ice.style.display = '';
      const g = iceGeom(hh), d = icePath(hh, g), top = -hh, x0 = -g.w / 2;
      ['iceBody', 'iceClipP', 'iceRim', 'iceEdge'].forEach(id => $(id).setAttribute('d', d));
      const fr = $('iceFrost'); fr.setAttribute('y', f1(-hh * .6)); fr.setAttribute('height', f1(hh * .6 + IB));
      // A tall shine down the left side, and a short one beside it.
      const gx = x0 + 9, gt = top + g.r * .7 + 7, gb = -12;
      let gd = '';
      if (gb - gt > 14) gd += `M${f1(gx)},${f1(gt + 4)} Q${f1(gx)},${f1(gt)} ${f1(gx + 5)},${f1(gt)} Q${f1(gx + 10)},${f1(gt)} ${f1(gx + 10)},${f1(gt + 4)} L${f1(gx + 8)},${f1(gb)} Q${f1(gx + 5)},${f1(gb + 4)} ${f1(gx + 2)},${f1(gb)} Z`;
      const sl = Math.min(46, (gb - gt) * .35);
      if (sl > 8) gd += ` M${f1(gx + 16)},${f1(gt + 2)} L${f1(gx + 20)},${f1(gt + 2)} L${f1(gx + 19)},${f1(gt + 2 + sl)} L${f1(gx + 17)},${f1(gt + 2 + sl)} Z`;
      $('iceGloss').setAttribute('d', gd);
      // Melt runs hang from the top edge and grow as it melts.
      let rd = '';
      [[-.3, 26, 3.4], [.06, 40, 4.4], [.31, 18, 3.4]].forEach(([fx, len0, rw]) => {
        const x = fx * g.w, len = Math.min(len0 * (.55 + .9 * g.k), hh - 12);
        if (len < 6) return;
        rd += `M${f1(x - rw)},${f1(top + 1)} L${f1(x - rw * .8)},${f1(top + len)} A${f1(rw * 1.3)},${f1(rw * 1.3)} 0 1 0 ${f1(x + rw * .8)},${f1(top + len)} L${f1(x + rw)},${f1(top + 1)} Z `;
      });
      $('iceRuns').setAttribute('d', rd);
      const wm = $('iceWarm'); wm.setAttribute('cx', 0); wm.setAttribute('cy', f1(top + 4)); wm.setAttribute('rx', f1(g.w * .55)); wm.setAttribute('ry', f1(Math.min(30, hh * .4)));
    }
    function iceSpeckles() {
      const r = C.rng(41);
      let o = '';
      for (let i = 0; i < 46; i++) o += `<circle cx="${f1(-80 + r() * 160)}" cy="${f1(-186 + r() * 180)}" r="${f1(.7 + r() * 1.6)}" fill="#fff" opacity="${f1(.35 + r() * .4)}"/>`;
      for (let i = 0; i < 8; i++) o += `<circle cx="${f1(-72 + r() * 144)}" cy="${f1(-180 + r() * 170)}" r="${f1(1.8 + r() * 2.6)}" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/>`;
      [[-56, -170, 6], [52, -120, 5], [-40, -40, 4.5], [60, -30, 5.5]].forEach(([x, y, q], i) => {
        o += `<path class="spk4" style="animation-delay:${i * .6}s" d="M${x},${y - q} Q${x + q * .2},${y - q * .2} ${x + q},${y} Q${x + q * .2},${y + q * .2} ${x},${y + q} Q${x - q * .2},${y + q * .2} ${x - q},${y} Q${x - q * .2},${y - q * .2} ${x},${y - q}Z" fill="#fff"/>`;
      });
      $('iceSpk').innerHTML = o;
    }
    function drawPond(rx) {
      const g = $('pondG');
      if (rx < 2) { g.style.display = 'none'; return; }
      g.style.display = '';
      const ry = rx * RYK, p = $('pond'), hi = $('pondHi');
      p.setAttribute('rx', f1(rx)); p.setAttribute('ry', f1(ry));
      hi.setAttribute('cx', f1(-rx * .28)); hi.setAttribute('cy', f1(-ry * .12)); hi.setAttribute('rx', f1(rx * .4)); hi.setAttribute('ry', f1(ry * .3));
    }

    // ---- The meadow: sky, sun, hills, grass, and flowers ----
    function drawSky() {
      const { W, H, R, sx, sy } = G, r = C.rng(5);
      let o = '';
      const cs = Math.max(10, R * .9), skyB = G.horizon - 34 * G.s;
      const block = { x0: G.cx - 100 * G.s, y0: G.baseY - 200 * G.s, x1: G.cx + 100 * G.s, y1: G.H };
      const keep = [block, G.sunBox, G.fabBox].filter(Boolean), hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      if (skyB > cs * 3) {
        [[.84, .16, 1], [.93, .5, .72], [.62, .1, .8], [.5, .3, .9], [.2, .62, .7], [.75, .34, .62]].forEach(([fx, fy, k], i) => {
          const q = cs * k, x = W * fx, y = Math.max(q * 1.4, Math.min(skyB - q, skyB * fy));
          if (keep.some(b => hit({ x0: x - q * 1.9, y0: y - q * 1.3, x1: x + q * 1.9, y1: y + q }, b))) return;
          o += `<g class="cloud" style="animation-delay:${-i * 5}s" fill="var(--cloud)" opacity=".92"><circle cx="${f1(x - q * 1.1)}" cy="${f1(y + q * .2)}" r="${f1(q * .7)}"/><circle cx="${f1(x)}" cy="${f1(y - q * .25)}" r="${f1(q)}"/><circle cx="${f1(x + q * 1.15)}" cy="${f1(y + q * .15)}" r="${f1(q * .75)}"/><rect x="${f1(x - q * 1.1)}" y="${f1(y)}" width="${f1(q * 2.3)}" height="${f1(q * .9)}" rx="${f1(q * .45)}"/></g>`;
        });
      }
      for (let i = 0; i < 22; i++) {
        const x = r() * W, y = r() * Math.max(10, skyB - 6), rr = Math.max(.8, Math.min(W, H) * (.002 + r() * .003));
        if (Math.hypot(x - sx, y - sy) < R * 2.4) continue;
        o += `<circle class="star" style="animation-delay:${f1(r() * 3)}s" cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="var(--star)"/>`;
      }
      $('sky').innerHTML = o;
    }
    function drawSun() {
      const { R, sx: x, sy: y } = G;
      let rays = '';
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, r1 = R * 1.18, r2 = R * (i % 2 ? 1.48 : 1.68);
        rays += `<path d="M${f1(x + Math.cos(a - .12) * r1)},${f1(y + Math.sin(a - .12) * r1)} L${f1(x + Math.cos(a) * r2)},${f1(y + Math.sin(a) * r2)} L${f1(x + Math.cos(a + .12) * r1)},${f1(y + Math.sin(a + .12) * r1)}Z"/>`;
      }
      const eye = sg => `<path d="M${f1(x + sg * R * .48)},${f1(y - R * .06)} Q${f1(x + sg * R * .32)},${f1(y - R * .3)} ${f1(x + sg * R * .16)},${f1(y - R * .06)}" />`;
      $('sunL').innerHTML = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 2.6)}" fill="url(#sunGlow)"/>
        <g id="sun"><g id="rays" style="fill:var(--sun-2);stroke:var(--sun-2)" stroke-width="${f1(R * .12)}" stroke-linejoin="round">${rays}</g>
        <circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="url(#sunG)"/>
        <g fill="none" style="stroke:var(--sun-face)" stroke-width="${f1(R * .11)}" stroke-linecap="round">${eye(-1)}${eye(1)}<path class="ssmile" d="M${f1(x - R * .32)},${f1(y + R * .2)} Q${f1(x)},${f1(y + R * .52)} ${f1(x + R * .32)},${f1(y + R * .2)}"/></g>
        <path class="sgrin" d="M${f1(x - R * .38)},${f1(y + R * .14)} Q${f1(x)},${f1(y + R * .78)} ${f1(x + R * .38)},${f1(y + R * .14)}Z" style="fill:var(--sun-face)"/>
        <g style="fill:var(--sun-cheek)" opacity=".55"><ellipse cx="${f1(x - R * .58)}" cy="${f1(y + R * .2)}" rx="${f1(R * .15)}" ry="${f1(R * .1)}"/><ellipse cx="${f1(x + R * .58)}" cy="${f1(y + R * .2)}" rx="${f1(R * .15)}" ry="${f1(R * .1)}"/></g></g>`;
    }
    function drawLand() {
      const { W, H, s } = G, hz = G.horizon, r = C.rng(9);
      let o = `<path d="M0,${f1(hz + 1)} L0,${f1(hz - 16 * s)} C${f1(W * .18)},${f1(hz - 32 * s)} ${f1(W * .34)},${f1(hz - 6 * s)} ${f1(W * .5)},${f1(hz - 13 * s)} C${f1(W * .68)},${f1(hz - 24 * s)} ${f1(W * .84)},${f1(hz - 4 * s)} ${W},${f1(hz - 19 * s)} L${W},${f1(hz + 1)} Z" style="fill:var(--hill)"/>`;
      o += `<rect x="0" y="${f1(hz)}" width="${W}" height="${f1(H - hz)}" fill="url(#grassG)"/>`;
      o += `<path d="M0,${f1(hz)} Q${f1(W * .25)},${f1(hz - 3 * s)} ${f1(W * .5)},${f1(hz)} T${W},${f1(hz)}" fill="none" style="stroke:var(--grass-edge)" stroke-width="${f1(Math.max(2, 3 * s))}"/>`;
      const tz = Math.max(3, 5 * s), bottom = H - G.rowH;
      let tufts = '';
      for (let i = 0; i < 40; i++) {
        const x = r() * W, y = hz + 6 + r() * Math.max(0, bottom - hz - 10);
        tufts += `M${f1(x - tz * .6)},${f1(y - tz)} L${f1(x)},${f1(y)} L${f1(x + tz * .1)},${f1(y - tz * 1.2)} M${f1(x)},${f1(y)} L${f1(x + tz * .7)},${f1(y - tz * .9)} `;
      }
      o += `<path d="${tufts}" fill="none" style="stroke:var(--tuft)" stroke-width="${f1(Math.max(1, s * 1.3))}" stroke-linecap="round" opacity=".7"/>`;
      $('land').innerHTML = o;
    }
    const PETAL = ['#ff7aa8', '#ffd23f', '#ffffff', '#b98cff', '#ff9b4a', '#ff5d6c', '#7fd0ff'];
    function flowerSvg(fz, col, tulip) {
      const hy = -fz * 1.5, pr = fz * .42, sw = f1(Math.max(1, fz * .16));
      let o = `<path d="M0,0 Q${f1(-fz * .18)},${f1(-fz * .75)} 0,${f1(hy)}" fill="none" style="stroke:var(--stem)" stroke-width="${sw}" stroke-linecap="round"/><ellipse cx="${f1(fz * .25)}" cy="${f1(-fz * .55)}" rx="${f1(fz * .3)}" ry="${f1(fz * .13)}" transform="rotate(-30 ${f1(fz * .25)} ${f1(-fz * .55)})" style="fill:var(--stem)"/>`;
      if (tulip) o += `<path d="M${f1(-fz * .42)},${f1(hy - fz * .1)} L${f1(-fz * .42)},${f1(hy - fz * .6)} L${f1(-fz * .2)},${f1(hy - fz * .38)} L0,${f1(hy - fz * .7)} L${f1(fz * .2)},${f1(hy - fz * .38)} L${f1(fz * .42)},${f1(hy - fz * .6)} L${f1(fz * .42)},${f1(hy - fz * .1)} Q${f1(fz * .42)},${f1(hy + fz * .25)} 0,${f1(hy + fz * .25)} Q${f1(-fz * .42)},${f1(hy + fz * .25)} ${f1(-fz * .42)},${f1(hy - fz * .1)}Z" fill="${col}"/>`;
      else {
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; o += `<circle cx="${f1(Math.cos(a) * pr)}" cy="${f1(hy + Math.sin(a) * pr)}" r="${f1(pr * .72)}" fill="${col}"/>`; }
        o += `<circle cx="0" cy="${f1(hy)}" r="${f1(pr * .58)}" fill="${col === '#ffd23f' ? '#ff9b4a' : '#ffd23f'}"/>`;
      }
      return o;
    }
    function makeFlowers() {
      const { W, H, s, cx, baseY } = G, fz = clamp(s * 10, 5.5, 30), r = C.rng(C.seed(13));
      const b0 = G.horizon + fz * .6, b1 = H - G.rowH - 2;
      const prx = G.pondMax * s + fz * .8, pry = G.pondMax * RYK * s + fz * .6, half = 88 * s;
      const avoid = [G.sunBox, G.backBox, G.againBox].filter(Boolean);
      const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const rowsN = b1 - b0 < fz * 1.2 ? (b1 - b0 > fz * .4 ? 1 : 0) : Math.min(3, Math.floor((b1 - b0) / (fz * 1.2)) + 1);
      const cands = [];
      for (let ri = 0; ri < rowsN; ri++) {
        const y = rowsN === 1 ? (b0 + b1) / 2 : b0 + (b1 - b0) * ri / (rowsN - 1);
        for (let x = fz * (1 + ri * .7); x < W - fz; x += fz * 2.4) {
          const px = x + (r() - .5) * fz * .8, py = y + (r() - .5) * fz * .3, k = .82 + .2 * (rowsN > 1 ? ri / (rowsN - 1) : 1);
          const dx = (px - cx) / prx, dy = (py - baseY) / pry;
          if (dx * dx + dy * dy < 1) continue;
          if (py < baseY + fz && Math.abs(px - cx) < half + fz) continue;
          const box = { x0: px - fz * .7 * k, y0: py - fz * 2.1 * k, x1: px + fz * .7 * k, y1: py + 1 };
          if (avoid.some(a => hit(box, a))) continue;
          cands.push({ x: px, y: py, k });
        }
      }
      for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
      const list = cands.slice(0, 28).map((c, i) => ({ ...c, o: i }));
      flowerN = list.length;
      list.sort((a, b) => a.y - b.y);
      $('flowers').innerHTML = list.map(c => `<g class="flw" data-o="${c.o}" transform="translate(${f1(c.x)} ${f1(c.y)}) scale(${f1(c.k)})" style="display:none"><g>${flowerSvg(fz, PETAL[c.o % PETAL.length], c.o % 3 === 1)}</g></g>`).join('');
    }
    function showFlowers(n, anim) {
      $('flowers').querySelectorAll('.flw').forEach(el => {
        const on = +el.dataset.o < n, was = el.style.display !== 'none';
        el.style.display = on ? '' : 'none';
        if (anim && on && !was && !S.rm) el.firstElementChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.4,1)' });
      });
      nShown = n;
    }

    // ---- The words: the row under the ice, and what the friend says ----
    const mctx = document.createElement('canvas').getContext('2d');
    function textW(str, fs) { mctx.font = `800 ${fs}px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width; }
    function syncRow() {
      const btn = G.btn || 40, atGoal = S.count >= S.goal;
      const side = atGoal ? Math.max(btn, C.againWidth()) + 18 : btn + 14;
      const room = G.W - side * 2;
      C.banner(false);
      count.textContent = awake ? C.reward() : t('of', { n: S.count, goal: S.goal });
      const put = (top, hh, w) => {
        row.style.top = top + 'px'; row.style.height = hh + 'px';
        count.style.maxWidth = Math.max(0, w) + 'px';
        count.hidden = w < 44 || hh < 16;
        if (count.hidden) return false;
        const fs = C.fit(count, hh * .74, 9);
        return !(fs < Math.max(awake ? 11 : 10, hh * .36) || count.scrollWidth > count.clientWidth + 1);
      };
      if (put(G.H - G.rowH, G.rowH, room)) return;
      // No room beside the button: at the goal in a tall window, the words go up in the sky.
      if (awake) {
        const top = G.sunBox.y1 + 4;
        let bottom = G.baseY + (HEAD.y0 + FR[kind].restDy) * G.s - 8;
        if (!say.hidden) bottom = Math.min(bottom, say.offsetTop - 8);
        const hh = Math.min(G.rowH, bottom - top);
        if (hh >= 24 && put(top + (bottom - top - hh) / 2, hh, G.W - 24)) return;
      }
      row.style.top = (G.H - G.rowH) + 'px'; row.style.height = G.rowH + 'px';
      count.hidden = true;
      C.banner(awake);   // (too long for either: the shell's own banner has it)
    }
    function sayText() {
      if (awake) return t('iceBlock.say.' + kind);
      if (S.count >= S.goal) return '';
      if (S.count === S.goal - 1 && S.count > 0) return t('iceBlock.oneMore');
      return friend.classList.contains('f-mouth') ? t('iceBlock.brr') : '';
    }
    function placeSay(pop) {
      const tail = $('tail'), txt = sayText();
      tail.style.display = 'none';
      if (!txt) { say.hidden = true; return; }
      const { s, cx, W } = G, dy = awake ? FR[kind].restDy : 0;
      const px = x => cx + x * s, py = y => G.baseY + (y + dy) * s;
      const mx = px(MOUTH[0]), my = py(MOUTH[1]), hl = px(HEAD.x0), hr = px(HEAD.x1), ht = py(HEAD.y0);
      const m = 4, rowTop = G.H - G.rowH, hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const forb = [G.sunBox, G.backBox, S.count >= S.goal ? againBox() : null].filter(Boolean);
      let best = null;
      for (let fs = clamp(s * 14, 10, 46); !best; fs = Math.max(10, fs * .88)) {
        const bw = Math.ceil(textW(txt, fs) + fs * 1.2) + 2, bh = Math.ceil(fs * 1.55), g = Math.max(4, s * 5);
        const yc = Math.min(my - bh * .55, (ht + my) / 2);
        const cands = [
          ['r', hr + g, yc - bh / 2], ['l', hl - g - bw, yc - bh / 2],
          ['a', clamp(mx - bw / 2, m, W - m - bw), ht - g - bh],
          ['r', hr - bw * .1, ht - bh * .4], ['l', hl - bw * .9, ht - bh * .4]
        ];
        for (const [side, x, y] of cands) {
          const box = { x0: x, y0: y, x1: x + bw, y1: y + bh };
          if (x < m || y < m || box.x1 > W - m || box.y1 > rowTop - 2) continue;
          if (forb.some(f => hit(box, f))) continue;
          best = { side, x, y, bw, bh, fs };
          break;
        }
        if (fs <= 10) break;
      }
      if (!best) { say.hidden = true; return; }
      const changed = say.hidden || say.textContent !== txt;
      say.hidden = false;
      say.textContent = txt;
      Object.assign(say.style, { left: best.x + 'px', top: best.y + 'px', width: best.bw + 'px', height: best.bh + 'px', lineHeight: best.bh + 'px', fontSize: f1(best.fs) + 'px' });
      // The tail points from the bubble toward the friend's mouth.
      const { x, y, bw, bh } = best, tl = Math.max(6, bh * .45);
      let p;
      if (best.side === 'r') p = [[x + bh * .3, y + bh * .3], [x + bh * .3, y + bh * .78], [x - tl * .7, y + bh * .9]];
      else if (best.side === 'l') p = [[x + bw - bh * .3, y + bh * .3], [x + bw - bh * .3, y + bh * .78], [x + bw + tl * .7, y + bh * .9]];
      else { const tx = clamp(mx, x + bh * .5, x + bw - bh * .5); p = [[tx - bh * .25, y + bh - 2], [tx + bh * .25, y + bh - 2], [tx + (mx - tx) * .3, y + bh + tl]]; }
      tail.setAttribute('d', 'M' + p.map(q => q.map(f1).join(',')).join(' L') + 'Z');
      tail.style.display = '';
      if (pop && changed && !S.rm) { say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); }
    }

    // Water rings where the friend stands in the pond: the back half behind it, the front half in front.
    function wakeRings(on) {
      const r = FR[kind].wake, y = 3, ry = r * RYK * 1.6;
      ['wakeB', 'wakeF'].forEach((id, i) => {
        const e = $(id);
        e.style.display = on && r ? '' : 'none';
        if (r) e.setAttribute('d', `M${-r},${y} A${r},${f1(ry)} 0 0 ${i} ${r},${y}`);
      });
    }
    function againBox() { const aw = C.againWidth(), g = G.gap || 8; return { x0: G.W - g - aw - 4, y0: G.H - G.bb - G.btn - 4, x1: G.W, y1: G.H }; }

    // ---- Drawing a count at rest ----
    function stopFx() {
      if (tw) { tw.cancel(); tw = null; }
      art.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      ['drops', 'steam', 'ripples'].forEach(id => { $(id).innerHTML = ''; });
      $('fx').querySelectorAll(':scope > :not(#tail)').forEach(e => e.remove());
      $('beamL').innerHTML = '';
      friend.classList.remove('no-shades');
      friend.querySelectorAll('.sac').forEach(e => { e.style.display = ''; });
      fwrap.style.transformOrigin = '';
    }
    // A resize, a new theme, language, or Reduce motion lands here. It ends a wake-up in progress at its last frame.
    function drawStatic() {
      run++;
      stopFx();
      awake = S.count >= S.goal;
      shownH = targetH(S.count); shownRx = pondRx(S.count);
      drawIce(shownH); drawPond(shownRx);
      showFlowers(flowersFor(S.count), false);
      setFlags(shownH, awake);
      fbase.setAttribute('transform', awake ? `translate(0 ${FR[kind].restDy})` : 'translate(0 0)');
      $('ring').style.display = awake && kind === 'alien' ? '' : 'none';
      wakeRings(awake);
      const sun = $('sun'); if (sun) sun.classList.toggle('grin', awake);
      placeSay(false);
      syncRow();
      if (awake) C.showAgain(0);
    }

    // ---- Little motions ----
    const anim = (el, kf, o) => el.animate(kf, o);
    function sunPulse(k = 1.14) {
      const sun = $('sun');
      if (sun) anim(sun, [{ transform: 'scale(1)' }, { transform: `scale(${k})`, offset: .35 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
    }
    function beam(strength = 1) {
      const { s, cx, baseY, sx, sy } = G, g = iceGeom(Math.max(shownH, 20)), ty = baseY - Math.max(shownH, 20) * s;
      const p = svgEl('polygon', { points: `${f1(sx)},${f1(sy)} ${f1(cx - g.w * .42 * s)},${f1(ty)} ${f1(cx + g.w * .2 * s)},${f1(ty)}`, fill: 'url(#beamG)', opacity: '0' });
      $('beamL').appendChild(p);
      anim(p, [{ opacity: 0 }, { opacity: .55 * strength, offset: .3 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => p.remove();
      anim($('iceWarm'), [{ opacity: 0 }, { opacity: .9 * strength, offset: .35 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' });
    }
    function ripple(x, k = 1) {
      const e = svgEl('ellipse', { cx: f1(x), cy: 1, rx: 8, ry: f1(8 * RYK * 2), fill: 'none', style: 'stroke:var(--water-hi)', 'stroke-width': '2', 'vector-effect': 'non-scaling-stroke' });
      e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
      $('ripples').appendChild(e);
      anim(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${5 * k})`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => e.remove();
    }
    function fallDrops(hh) {
      const g = iceGeom(hh);
      [-1, 1].forEach((sg, i) => {
        const x = sg * (g.w / 2 - 2), e = svgEl('path', { d: `M${f1(x)},${f1(-hh * .55 - 5)} q4,6 0,9 q-4,-3 0,-9Z`, style: 'fill:var(--water-1);stroke:var(--water-hi)', 'stroke-width': '1' });
        $('drops').appendChild(e);
        anim(e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${sg * 4}px, ${f1(hh * .55)}px)`, opacity: 1 }], { duration: 380 + i * 90, delay: 60 + i * 80, easing: 'cubic-bezier(.5,0,1,1)', fill: 'backwards' }).onfinish = () => { e.remove(); ripple(x + sg * 6, .8); };
      });
    }
    function steam(hh) {
      const g = iceGeom(hh);
      [-.22, .18].forEach((fx, i) => {
        const x = fx * g.w, e = svgEl('path', { d: `M${f1(x)},${f1(-hh - 2)} c-5,-7 5,-13 0,-20 c-5,-7 5,-13 0,-20`, fill: 'none', stroke: '#fff', 'stroke-width': '3.2', 'stroke-linecap': 'round', opacity: '0' });
        $('steam').appendChild(e);
        anim(e, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: .75, offset: .3 }, { transform: 'translateY(-26px)', opacity: 0 }], { duration: 900, delay: i * 140, easing: 'ease-out' }).onfinish = () => e.remove();
      });
    }
    // Water flies off the friend, in window pixels.
    function spray(n, fromY, spread) {
      const { s, cx, baseY } = G, r = C.rng(S.count * 31 + 5), y0 = baseY + fromY * s;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * (.05 + .9 * (i / (n - 1))) + (r() - .5) * .3, d = (55 + r() * 70) * s * spread;
        const e = svgEl('circle', { cx: f1(cx + Math.cos(a) * 30 * s), cy: f1(y0 + Math.sin(a) * 30 * s), r: f1(Math.max(1.6, 3.4 * s * (.6 + r() * .6))), style: 'fill:var(--water-1);stroke:var(--water-hi)', 'stroke-width': '1' });
        $('fx').appendChild(e);
        const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
        anim(e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${f1(dx * .6)}px, ${f1(dy * .6 - 10 * s)}px)`, opacity: 1, offset: .5 }, { transform: `translate(${f1(dx)}px, ${f1(dy + 40 * s)}px)`, opacity: 0 }], { duration: 650 + r() * 250, easing: 'ease-out' }).onfinish = () => e.remove();
      }
    }
    function splash(rx, n = 12) {
      const r = C.rng(n * 7 + S.count);
      for (let i = 0; i < n; i++) {
        const sg = i % 2 ? 1 : -1, x = sg * rx * (.15 + r() * .55), up = 50 + r() * 70, out = sg * (20 + r() * 50);
        const e = svgEl('circle', { cx: f1(x), cy: -2, r: f1(2.5 + r() * 2.5), style: 'fill:var(--water-1);stroke:var(--water-hi)', 'stroke-width': '1' });
        $('drops').appendChild(e);
        anim(e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${f1(out * .5)}px, ${f1(-up)}px)`, offset: .45 }, { transform: `translate(${f1(out)}px, 4px)`, opacity: .2 }], { duration: 700 + r() * 200, easing: 'ease-out' }).onfinish = () => e.remove();
      }
    }
    function sparkle(x, y, q, delay = 0) {
      const e = svgEl('path', { d: `M${f1(x)},${f1(y - q)} Q${f1(x + q * .2)},${f1(y - q * .2)} ${f1(x + q)},${f1(y)} Q${f1(x + q * .2)},${f1(y + q * .2)} ${f1(x)},${f1(y + q)} Q${f1(x - q * .2)},${f1(y + q * .2)} ${f1(x - q)},${f1(y)} Q${f1(x - q * .2)},${f1(y - q * .2)} ${f1(x)},${f1(y - q)}Z`, fill: '#ffe14d', stroke: '#fff', 'stroke-width': '1' });
      e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
      $('fx').appendChild(e);
      anim(e, [{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: 'scale(1.3) rotate(45deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }], { duration: 700, delay, easing: 'ease-out', fill: 'backwards' }).onfinish = () => e.remove();
    }
    // In window pixels, where a friend's point is.
    const toPx = (x, y) => [G.cx + x * G.s, G.baseY + y * G.s];

    // ---- Sounds: drips, crackles, a splash, and a bright finish. All made here. ----
    const drip = k => { C.snd.tone({ f: 620 + k * 520, f2: 1250 + k * 640, glide: .06, dur: .14, vol: .07 }); C.snd.tone({ f: 980 + k * 500, f2: 1500 + k * 500, glide: .05, dur: .1, vol: .04, at: .17 }); };
    const crackle = (at = 0) => { for (let i = 0; i < 4; i++) C.snd.noise({ freq: 4200 + i * 700, q: 4, dur: .05, vol: .035, at: at + i * .05 }); C.snd.tone({ f: 900, f2: 600, dur: .12, vol: .03, at }); };
    const chirp = () => C.snd.tone({ f: 760, f2: 1180, dur: .12, vol: .05, type: 'triangle' });
    const splashSnd = () => { C.snd.noise({ type: 'lowpass', freq: 2600, freq2: 300, q: .7, dur: .6, vol: .1 }); C.snd.tone({ f: 220, f2: 90, dur: .25, vol: .06 }); };
    const boing = () => C.snd.tone({ f: 260, f2: 640, glide: .18, dur: .26, vol: .07, type: 'triangle' });
    const bling = () => { C.snd.bell(1568, { vol: .06 }); C.snd.bell(2349, { at: .09, vol: .05 }); };
    const fanfare = () => [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .055, dur: 1.4 }));
    const VOICE = {
      frog: () => { [0, .32].forEach(at => C.snd.tone({ f: 150, f2: 110, dur: .2, vol: .09, type: 'sawtooth', lp: 700, at })); },
      dodo: () => { C.snd.tone({ f: 520, f2: 760, dur: .16, vol: .06, type: 'square', lp: 1800 }); C.snd.tone({ f: 640, f2: 420, dur: .2, vol: .05, type: 'square', lp: 1800, at: .2 }); },
      alien: () => { [880, 1320, 990, 1480].forEach((f, i) => C.snd.tone({ f, dur: .09, vol: .045, type: 'square', lp: 2600, at: i * .1 })); },
      fish: () => { [0, .16, .3].forEach((at, i) => C.snd.tone({ f: 300 + i * 90, f2: 700 + i * 120, glide: .08, dur: .11, vol: .06, at })); }
    };

    // ---- One step ----
    function stepAnim(dir) {
      const g = C.gen(), h1 = targetH(S.count), r1 = pondRx(S.count), n1 = flowersFor(S.count);
      if (S.rm) { drawStatic(); if (dir > 0) drip(S.count / S.goal); else crackle(); return; }
      stopFx();
      awake = false;
      const h0 = shownH, r0 = shownRx, was = freeParts(h0);
      syncRow();
      if (dir > 0) {
        sunPulse(); beam(); if (h0 >= L.top) steam(h0); fallDrops(h0); drip(S.count / S.goal);
        showFlowers(n1, true);
        C.busy(760);
        tw = tween(560, k => { shownH = h0 + (h1 - h0) * k; drawIce(shownH); shownRx = r0 + (r1 - r0) * k; drawPond(shownRx); }, ease.out);
        tw.then(done => {
          if (!done || g !== C.gen()) return;
          tw = null;
          setFlags(h1, false);
          const now = freeParts(h1), woke = PARTS.filter(p => now[p] && !was[p]);
          if (woke.length) {
            chirp();
            woke.forEach(p => {
              const el = friend.querySelector(p === 'eyes' ? '.eo' : p === 'top' ? '.p-top' : p === 'mouth' ? '.p-mouth' : '.arm.r');
              if (!el) return;
              if (p !== 'arms') { el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center'; }
              anim(el, p === 'arms' ? [{ transform: 'rotate(0)' }, { transform: 'rotate(-30deg)', offset: .5 }, { transform: 'rotate(0)' }] : [{ transform: 'scale(.2)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' });
            });
            const [x, y] = toPx(HEAD.x1 * .8, HEAD.y0 + 6); sparkle(x, y, 9 * G.s);
          }
          if (S.count === S.goal - 1) anim(fwrap, [0, -2.5, 2.5, -2, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 420 });
          placeSay(true);
        });
      } else {
        crackle();
        setFlags(h1, false);
        showFlowers(n1, false);
        C.busy(440);
        tw = tween(360, k => { shownH = h0 + (h1 - h0) * k; drawIce(shownH); shownRx = r0 + (r1 - r0) * k; drawPond(shownRx); }, ease.out);
        tw.then(done => { if (done && g === C.gen()) { tw = null; placeSay(false); } });
        placeSay(false);
      }
    }

    // ---- The goal: the last ice melts, the friend shakes dry, does its trick, and puts on sunglasses ----
    async function payoff() {
      const g = C.gen(), F = FR[kind];
      C.busy(3900);
      if (S.rm) { drawStatic(); fanfare(); C.showAgain(0); return; }
      stopFx();
      say.hidden = true; $('tail').style.display = 'none';
      const r = run, live = () => g === C.gen() && r === run;
      sunPulse(1.3); beam(1.4); drip(1);
      await anim($('ice'), [0, -2.5, 2.5, -2.5, 2.5, 0].map(d => ({ transform: `translateX(${d}px)` })), { duration: 340 }).finished.catch(() => {});
      if (!live()) return;
      splashSnd();
      const h0 = shownH, r0 = shownRx, r1 = G.pondMax;
      tw = tween(460, k => { shownH = h0 * (1 - k); drawIce(shownH); shownRx = r0 + (r1 - r0) * k; drawPond(shownRx); }, ease.inOut);
      if (!(await tw) || !live()) return;
      tw = null;
      splash(r1 * .7, 14); ripple(0, 2.4); ripple(0, 1.4);
      showFlowers(flowerN, true);
      friend.classList.add('no-shades');
      setFlags(0, true);
      fidle.setAttribute('class', '');
      $('sun').classList.add('grin');
      // Shake dry, like a puppy out of the bath.
      spray(18, -95, 1);
      C.snd.noise({ freq: 900, freq2: 2400, q: 1.2, dur: .5, vol: .05 });
      await anim(fwrap, [0, -9, 9, -9, 9, -6, 6, -3, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 640, easing: 'ease-in-out' }).finished.catch(() => {});
      if (!live()) return;
      await GAG[kind](live);
      if (!live()) return;
      fbase.setAttribute('transform', `translate(0 ${F.restDy})`);
      fwrap.getAnimations().forEach(a => a.cancel());
      fwrap.style.transformOrigin = '';
      // Sunglasses drop in from the sky.
      friend.classList.remove('no-shades');
      const sh = friend.querySelector('.shades');
      anim(sh, [{ transform: 'translateY(-150px) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(6px) rotate(3deg)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
      await sleep(380);
      if (!live()) return;
      bling();
      const eyeEl = friend.querySelector('.shades path:last-child');
      if (eyeEl) { const b = eyeEl.getBBox(), [x, y] = toPx(b.x, b.y + F.restDy); sparkle(x, y, 12 * G.s); }
      awake = true;
      fidle.setAttribute('class', F.restDy ? 'bob' : 'on');
      $('ring').style.display = kind === 'alien' ? '' : 'none';
      wakeRings(true);
      fanfare(); VOICE[kind]();
      placeSay(true); syncRow();
      if (!count.hidden) anim(count, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
      C.showAgain(350);
    }
    // Each friend's own trick, run on the friend's wrapper in its own units.
    const GAG = {
      async frog(live) {
        boing();
        await anim(fwrap, [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(3px) scale(1.1,.88)', offset: .15 }, { transform: 'translateY(-78px) scale(.94,1.08)', offset: .5 }, { transform: 'translateY(0) scale(1.12,.88)', offset: .86 }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' }).finished.catch(() => {});
        if (!live()) return;
        splash(60, 8); ripple(0, 1.6); C.snd.noise({ type: 'lowpass', freq: 1400, freq2: 300, dur: .3, vol: .06 });
        const sac = friend.querySelector('.sac'); sac.style.display = 'inline';
        VOICE.frog();
        await anim(sac, [{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .28 }, { transform: 'scale(.45)', offset: .5 }, { transform: 'scale(1.2)', offset: .76 }, { transform: 'scale(0)' }], { duration: 900, easing: 'ease-in-out' }).finished.catch(() => {});
        sac.style.display = '';
      },
      async dodo(live) {
        friend.querySelectorAll('.arm').forEach(a => anim(a, [{ transform: 'rotate(0)' }, { transform: `rotate(${a.classList.contains('l') ? 38 : -38}deg)` }, { transform: 'rotate(0)' }], { duration: 130, iterations: 8 }));
        C.snd.noise({ freq: 700, q: .8, dur: .9, vol: .04 });
        await anim(fwrap, [{ transform: 'translateY(0)' }, { transform: 'translateY(-30px)', offset: .22 }, { transform: 'translateY(0) scale(1.08,.92)', offset: .42 }, { transform: 'translateY(-44px)', offset: .68 }, { transform: 'translateY(0) scale(1.1,.9)', offset: .9 }, { transform: 'none' }], { duration: 1040, easing: 'ease-in-out' }).finished.catch(() => {});
        if (live()) VOICE.dodo();
      },
      async alien() {
        $('ring').style.display = '';
        anim($('ring'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 400 });
        VOICE.alien();
        await anim(fwrap, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-34px) rotate(-8deg)', offset: .45 }, { transform: 'translateY(-22px) rotate(8deg)', offset: .75 }, { transform: 'translateY(-12px) rotate(0)' }], { duration: 960, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
      },
      async fish(live) {
        await anim(fwrap, [{ transform: 'translateY(0)' }, { transform: 'translateY(84px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
        if (!live()) return;
        splash(70, 10); ripple(0, 2); splashSnd();
        await sleep(140);
        if (!live()) return;
        fwrap.style.transformOrigin = '50% 50%';
        VOICE.fish();
        await anim(fwrap, [{ transform: 'translateY(84px) rotate(0deg)' }, { transform: 'translateY(-110px) rotate(-180deg)', offset: .5 }, { transform: 'translateY(50px) rotate(-360deg)' }], { duration: 980, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
        if (!live()) return;
        splash(70, 10); ripple(0, 2.2); C.snd.noise({ type: 'lowpass', freq: 1800, freq2: 300, dur: .35, vol: .07 });
      }
    };

    // ---- New friend: a fresh block freezes from the ground up ----
    function freezeIn() {
      const g = C.gen();
      buildFriend(); makeFlowers();
      drawStatic();
      if (S.rm) return;
      C.busy(900);
      crackle(); crackle(.22); crackle(.44);
      const r0 = G.pondMax;
      drawIce(0); drawPond(r0);
      const [x, y] = toPx(0, -95);
      const burst = svgEl('circle', { cx: f1(x), cy: f1(y), r: f1(100 * G.s), fill: '#fff', opacity: '0' });
      burst.style.transformBox = 'fill-box'; burst.style.transformOrigin = 'center';
      $('fx').appendChild(burst);
      anim(burst, [{ opacity: .7, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 600, easing: 'ease-out' }).onfinish = () => burst.remove();
      tw = tween(760, k => { shownH = HF * k; drawIce(shownH); shownRx = r0 + (RX0 - r0) * k; drawPond(shownRx); }, ease.out);
      tw.then(done => { if (done && g === C.gen()) { tw = null; drawStatic(); } });
    }

    // ---- Layout ----
    function layout(W, H) {
      G.W = W; G.H = H;
      art.setAttribute('viewBox', `0 0 ${W} ${H}`);
      G.rowH = Math.round(clamp(Math.min(H * .12, W * .14), 18, 86));
      G.pad = Math.round(clamp(H * .02, 2, 12));
      const top = Math.max(6, H * .03);
      G.s = Math.max(.2, Math.min((H - G.rowH - G.pad - top) / (HF + 6 + RYR), (W - 2 * Math.max(10, W * .08)) / 186));
      G.cx = W / 2;
      G.baseY = H - G.rowH - G.pad - RYR * G.s;
      G.horizon = G.baseY - 24 * G.s;
      G.pondMax = Math.min(PMAX, (W / 2 - 6) / G.s);
      stage.setAttribute('transform', `translate(${f1(G.cx)} ${f1(G.baseY)}) scale(${G.s.toFixed(4)})`);
      row.style.top = (H - G.rowH) + 'px'; row.style.height = G.rowH + 'px';
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      const bb = Math.max(2, (G.rowH - btn) / 2);
      win.style.setProperty('--btn-bottom', bb + 'px');
      G.btn = btn;
      G.backBox = { x0: gap - 4, y0: H - bb - btn - 4, x1: gap + btn + 4, y1: H };
      G.gap = gap; G.bb = bb;
      G.againBox = againBox();
      G.R = clamp(Math.min(W, H) * .075, 10, 64);
      G.sx = G.sy = G.R * 1.8 + 3;
      G.sunBox = { x0: 0, y0: 0, x1: G.sx + G.R * 1.75, y1: G.sy + G.R * 1.75 };
      drawSky(); drawSun(); drawLand(); makeFlowers();
      if (!built) buildFriend();
      drawStatic();
    }

    iceSpeckles();
    return {
      round() { kind = C.pick('friend', KINDS); built = false; },
      layout,
      rewardBox: (w, h) => ({ x: w * .04, y: h, w: w * .92, h: 0 }),   // (its face is at the top)
      render(o) {
        if (o.reason === 'again') { freezeIn(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { syncRow(); payoff(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); crackle(); return; }
        stepAnim(o.dir);
      },
      bump(dir) {
        if (dir <= 0 || !awake) return;
        VOICE[kind]();
        placeSay(true);
        if (!S.rm) anim(fwrap, [{ transform: 'none' }, { transform: 'translateY(-22px) scale(.97,1.05)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const fp = freeParts(shownH);
        return { kind, awake, h: f1(targetH(S.count)), shown: f1(shownH), free: PARTS.filter(p => awake || fp[p]), levels: { ...L },
          flowers: nShown, slots: flowerN, pond: f1(shownRx), say: say.hidden ? '' : say.textContent, count: count.hidden ? '' : count.textContent };
      }
    };
  }
});
