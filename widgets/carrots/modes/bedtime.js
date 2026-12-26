/*
 * Bedtime.
 * A bear gets ready for bed. Each tap brings one cozy thing in a bedtime routine: pajamas, bunny slippers,
 * warm milk, the lamp, a story, a quilt, a nightcap, a stuffed salmon, and the mouse in the drawer goes to bed too.
 * Each tap also lights one star on the string of star lights, plays the next note of a lullaby, and makes the bear's
 * eyes a little heavier. It yawns along the way and nods off near the end. Outside its window the sun sets, the stars
 * come out, and the moon rises.
 * At the goal the last star lights, the bear gives a huge yawn, snuggles down, and falls asleep. Z's drift up into a
 * dream of sheep jumping a fence, with a salmon now and then. The moon puts on a nightcap. Wake up starts a new night.
 * The judges worried a dimming window is hard to read on a bright board. So the room never dims. Night shows only
 * through the bear's own window. In the room, the lamp and the star lights make it glow warmer, and the words sit on
 * solid cards.
 */
Carrots.mode({
  key: 'bedtime',
  again: 'bedtime.again',
  css: `
    /* ---- Bedtime ---- */
    :root {
      --wall: #fbefdf; --paper-dot: #f1dcc0; --base: #ecd2b0; --floor: #e0b383; --floor-line: #c99660;
      --wood: #c98b57; --wood-2: #a96d3e; --wood-hi: #dca574; --wood-line: #7e4c2a;
      --pillow: #fffaf3; --pillow-2: #e6d5bf; --sheet: #f7f2ea; --sheet-2: #dccfbd;
      --q1: #f4a7a3; --q2: #9fcbee; --q3: #ffd98a; --q4: #b5e0ad; --q5: #d8b8ef; --stitch: rgba(255, 255, 255, .8);
      --fur: #b8784a; --fur-line: #6a3f22; --muzzle: #f1d1a8; --ear: #e5a07c;
      --pj: #6f95de; --pj-2: #e3ecff; --cap: #e86a73; --cap-2: #ffe2a8; --book: #4f9a78; --book-2: #2f6e52;
      --string: #b08a62; --star-off: #f3e2c6; --star-edge-off: #d9bf98; --star-on: #ffcc33; --star-edge: #e09a10; --glow: #ffd768;
      --shade-off: #f4e7cc; --shade-on: #ffe58f; --rug: #e0857f; --rug-2: #fbd2b4;
      --frame: #fffaf2; --frame-2: #d8c2a2; --curtain: #f3b49b; --curtain-2: #e0957a;
      --card: rgba(255, 251, 244, .94); --card-edge: rgba(126, 76, 42, .28); --count: #6b4528; --words: #5a3a1e;
      --dream: #ffffff; --dream-edge: #c9bfe6; --dream-sky: #ece6ff; --dream-hill: #bfe3b4; --z: #6d7bd0;
    }
    :root[data-dark="1"] {
      --wall: #2e2c4e; --paper-dot: #3b3966; --base: #24223f; --floor: #50392f; --floor-line: #3f2c24;
      --wood: #91603d; --wood-2: #70462b; --wood-hi: #a8754c; --wood-line: #3f2414;
      --pillow: #ebe5f5; --pillow-2: #b9afd2; --sheet: #e2dcef; --sheet-2: #aea4c8;
      --q1: #e0918f; --q2: #86afd8; --q3: #e6c272; --q4: #96c690; --q5: #b9a0dc; --stitch: rgba(255, 255, 255, .55);
      --fur: #c08050; --fur-line: #4a2a14; --muzzle: #f1d1a8; --ear: #e5a07c;
      --pj: #7d9fe6; --pj-2: #e3ecff; --cap: #e86a73; --cap-2: #ffe2a8; --book: #4f9a78; --book-2: #2a5f47;
      --string: #8c7a9e; --star-off: #4a4774; --star-edge-off: #5f5b8c; --star-on: #ffd84a; --star-edge: #e6a514; --glow: #ffcf5a;
      --shade-off: #cfc4ad; --shade-on: #ffe28a; --rug: #a9545f; --rug-2: #d6977f;
      --frame: #dcd5ea; --frame-2: #9d93bb; --curtain: #7b69aa; --curtain-2: #64548f;
      --card: rgba(27, 24, 50, .92); --card-edge: rgba(255, 255, 255, .16); --count: #fde8c8; --words: #fff1d6;
      --dream: #f7f4ff; --dream-edge: #9a90c6; --dream-sky: #dcd5fb; --dream-hill: #a3d39a; --z: #c3cbff;
    }
    #win { background: var(--wall); }
    #room { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #row, #wrow { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count, #words {
      box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      border-radius: 999px; background: var(--card); box-shadow: 0 0 0 1px var(--card-edge), 0 2px 6px rgba(0, 0, 0, .12);
      font-weight: 800; letter-spacing: -.01em; line-height: 1;
    }
    #count { color: var(--count); font-variant-numeric: tabular-nums; }
    #words { color: var(--words); }
    #count[hidden], #words[hidden] { display: none; }
    #words.show { animation: wordsIn .6s cubic-bezier(.2, .9, .3, 1.25) both; }
    @keyframes wordsIn { from { opacity: 0; transform: scale(.7); } to { opacity: 1; transform: none; } }
    body.rm #words.show { animation: none; }
  
    .item, .st .on, #bearIn, #dream, #zzz .zz, .pop { transform-box: fill-box; transform-origin: 50% 70%; }
    .st .on { transform-origin: center; }
    #bearIn { transform-origin: 50% 100%; }
    #dream { transform-origin: 8% 92%; }
    #head { transform-box: fill-box; transform-origin: 50% 88%; }
    #eyesOpen { transform-box: fill-box; transform-origin: center; }
    #yawnG { transform-box: fill-box; transform-origin: 50% 10%; }
    .sleepy #head { animation: nod 5.2s ease-in-out infinite; }
    @keyframes nod { 0%, 56%, 100% { transform: none; } 70% { transform: rotate(5deg) translateY(2.5px); } 76% { transform: rotate(5.5deg) translateY(3px); } 82% { transform: rotate(-1.5deg); } 88% { transform: none; } }
    .asleep #head, .asleep #quiltG, .asleep #paws, .asleep #plushLie { animation: breathe 3.8s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: none; } to { transform: translateY(-1.3px); } }
    .asleep .st .on { animation: twinkle 2.8s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: none; } 50% { transform: scale(.84) rotate(8deg); } }
    .steam { animation: steam 2.6s ease-in-out infinite; }
    .steam.s2 { animation-delay: -1.3s; }
    @keyframes steam { 0% { transform: translateY(2px); opacity: 0; } 40% { opacity: .85; } 100% { transform: translateY(-6px); opacity: 0; } }
    #zzz .zz { transform-origin: center; }
    .asleep #zzz .zz { animation: zz 3.3s ease-in-out infinite; }
    @keyframes zz { 0% { transform: translate(-5px, 7px) scale(.5); opacity: 0; } 22%, 72% { opacity: 1; } 100% { transform: translate(6px, -8px) scale(1.15); opacity: 0; } }
    .asleep .jx { animation: jx 4.2s linear infinite; }
    .asleep .jy { animation: jy 4.2s linear infinite; }
    @keyframes jx { from { transform: translateX(-26px); } to { transform: translateX(146px); } }
    @keyframes jy { 0%, 38% { transform: translateY(0); animation-timing-function: cubic-bezier(.3, .6, .5, 1); } 50% { transform: translateY(-20px); animation-timing-function: cubic-bezier(.5, 0, .7, .4); } 62%, 100% { transform: translateY(0); } }
    .mz { opacity: 0; }
    .asleep .mz { opacity: 1; animation: zz 3.6s ease-in-out infinite -1s; transform-box: fill-box; transform-origin: center; }
    body.rm #room * { animation: none !important; }
  `,
  html: `
    <svg id="room" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
    <div id="wrow"><div id="words" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;
    // The bedtime routine, in order. Each step brings the next ones.
    const ITEMS = ['pj', 'slippers', 'milk', 'lamp', 'book', 'quilt', 'cap', 'plush', 'mouse'];
    const W0 = 480, H0 = 286, FY = 232;               // the room's drawing, and its floor line
    const CORE = { x: 154, w: 326 };                   // the bed and night table, for tall windows
    const POSE = {
      sit: { bx: 280, by: 122, br: 0, qt: 186, qd: -2, pl: [264, 188], pr: [296, 188] },
      lie: { bx: 280, by: 144, br: -8, qt: 176, qd: -4, pl: [262, 173], pr: [300, 173] }
    };
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('room'), row = $('row'), wrow = $('wrow'), countEl = $('count'), wordsEl = $('words');
    const n1 = v => Math.round(v * 100) / 100;
    // run counts redraws, so a redraw ends the goal's play. hold keeps the count up until the bear is asleep. naming: Sweet
    // dreams! comes first, and then the reward.
    let L = {}, E = {}, naming = false, shownItems = 0, litStars = 0, curLid = 0, skyP = 0, lying = false, tw = null, run = 0, hold = false;

    // ---- Small helpers ----
    const starD = (r, ir = .47) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * ir : r; d += (i ? 'L' : 'M') + n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr); } return d + 'Z'; };
    const sparkD = r => `M0,${n1(-r)} Q${n1(r * .16)},${n1(-r * .16)} ${n1(r)},0 Q${n1(r * .16)},${n1(r * .16)} 0,${n1(r)} Q${n1(-r * .16)},${n1(r * .16)} ${n1(-r)},0 Q${n1(-r * .16)},${n1(-r * .16)} 0,${n1(-r)}Z`;
    const hexRGB = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const ramp = (stops, p) => { for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) { const [p0, c0] = stops[i - 1], [p1, c1] = stops[i]; return mix(c0, c1, clamp((p - p0) / (p1 - p0), 0, 1)); } return stops[stops.length - 1][1]; };
    const SKY = [
      [[0, '#86b9ee'], [.5, '#4a5aa8'], [1, '#121946']],
      [[0, '#f6c7a4'], [.5, '#9a77b8'], [1, '#1f2862']],
      [[0, '#ffaf7f'], [.5, '#ee9a8e'], [1, '#2f3878']]
    ];
    const HILL1 = [[0, '#86b38a'], [.6, '#4b5f86'], [1, '#283660']], HILL2 = [[0, '#5f9466'], [.6, '#36466e'], [1, '#1b2648']];
    // The step each cozy thing arrives on. The first comes on step one, and the last one step before the goal.
    const itemStep = i => { const G1 = S.goal - 1, N = ITEMS.length; return G1 >= N ? 1 + Math.round(i * (G1 - 1) / (N - 1)) : Math.ceil((i + 1) * G1 / N - 1e-9); };
    const itemsAt = k => k >= S.goal ? ITEMS.length : ITEMS.filter((_, i) => itemStep(i) <= k).length;
    const lidAt = k => k >= S.goal ? 1 : .72 * k / (S.goal - 1);
    const itemOn = id => ITEMS.indexOf(id) < shownItems;
    // A yawn at about a third and two thirds of the way.
    const yawnAt = k => { const G1 = S.goal - 1; return k < G1 && Math.floor(3 * k / G1) > Math.floor(3 * (k - 1) / G1) && k / G1 >= .3; };

    // ---- Drawing: the bear's window ----
    function skySvg() {
      const curtain = `<path d="M-22,-9 H16 C12,20 14,44 20,62 C14,66 10,70 8,74 C2,92 -8,104 -22,114 Z" fill="var(--curtain)"/>
        <path d="M-12,-6 C-12,30 -14,70 -16,108 M2,-6 C2,24 4,46 9,62" stroke="var(--curtain-2)" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="12" cy="66" rx="8.5" ry="4.6" fill="var(--curtain-2)"/>`;
      const stars = [[20, 20, 2.4], [66, 16, 2], [44, 30, 1.8], [88, 36, 2.2], [26, 44, 1.7], [60, 46, 1.6], [84, 18, 1.5]]
        .map(([x, y, r]) => `<path class="skyStar" opacity="0" transform="translate(${x} ${y})" d="${sparkD(r * 1.5)}" fill="#fff7cf"/>`).join('');
      return `<rect x="-26" y="-13" width="156" height="5" rx="2.5" fill="var(--wood-2)"/><circle cx="-26" cy="-10.5" r="4.5" fill="var(--wood-2)"/><circle cx="130" cy="-10.5" r="4.5" fill="var(--wood-2)"/>
        <rect id="skyFrame" x="0" y="0" width="104" height="100" rx="5" fill="var(--frame)" stroke="var(--frame-2)" stroke-width="2.5"/>
        <rect x="8" y="8" width="88" height="84" rx="2" fill="url(#skyG)"/>
        <g clip-path="url(#skyClip)">
          ${stars}
          <g id="sun" transform="translate(52 72)"><circle r="22" fill="#ffe2a0" opacity=".5"/><circle r="13" fill="#ffc95e"/></g>
          <g id="moon" opacity="0" transform="translate(72 46)">
            <circle r="11" fill="#fff2c2"/><circle cx="-4" cy="-3" r="2.4" fill="#f1dc9c"/><circle cx="4" cy="4" r="1.8" fill="#f1dc9c"/><circle cx="5" cy="-5" r="1.3" fill="#f1dc9c"/>
            <g id="moonFace" opacity="0">
              <path d="M-6,-1 q2,2 4,0 M2,-1 q2,2 4,0" stroke="#8a6a2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
              <path d="M-2.4,4 q2.4,2 4.8,0" stroke="#8a6a2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
              <path d="M-10,-5 C-9,-14 2,-17 8,-12 C12,-9 15,-4 16,2 C12,-3 8,-6 6,-6 Q-2,-8 -10,-5Z" fill="var(--cap)" stroke="#8a3a3a" stroke-width=".9" stroke-linejoin="round"/>
              <path d="M-11,-4.5 Q-1,-9 7,-6" stroke="#fff8ee" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <circle cx="16" cy="3" r="2.6" fill="#fff8ee"/>
            </g>
          </g>
          <path id="hill1" d="M8,74 Q26,62 46,70 Q70,78 96,64 V92 H8Z" fill="#86b38a"/>
          <g transform="translate(22 58)"><path d="M0,7 L6.5,0 L13,7Z" fill="#b5524a"/><rect x="1.8" y="7" width="9.4" height="7.5" fill="#efdcbf"/><rect id="houseWin" x="5" y="9" width="3.2" height="3.2" fill="#6b5a4a"/></g>
          <path id="hill2" d="M8,84 Q36,74 60,82 Q80,88 96,80 V92 H8Z" fill="#5f9466"/>
        </g>
        <rect x="8" y="8" width="88" height="84" rx="2" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="2"/>
        <path d="M52,8 V92 M8,50 H96" stroke="var(--frame)" stroke-width="4.5"/>
        <rect x="-7" y="97" width="118" height="10" rx="3" fill="var(--frame)" stroke="var(--frame-2)" stroke-width="2"/>
        <path d="M83,97 L85,87 H97 L99,97Z" fill="#d9825b"/>
        <g fill="#5fae6a"><ellipse cx="87" cy="81" rx="3.6" ry="7" transform="rotate(-24 87 81)"/><ellipse cx="95" cy="80" rx="3.6" ry="7.5" transform="rotate(20 95 80)"/><ellipse cx="91" cy="77" rx="3.2" ry="8"/></g>
        ${curtain}<g transform="translate(104 0) scale(-1 1)">${curtain}</g>`;
    }

    // ---- Drawing: the bear ----
    function bearSvg() {
      const eye = (x, side) => `<ellipse cx="${x}" cy="-5" rx="5.2" ry="6.2" fill="#2b1a10"/><circle cx="${x + 1.7}" cy="-7.6" r="1.9" fill="#fff"/>
        <rect id="lid${side}" x="${x - 7}" y="-11.6" width="14" height="0" fill="var(--fur)" clip-path="url(#eye${side})"/>
        <path id="line${side}" d="M${x - 6},-11.6 Q${x},-10.4 ${x + 6},-11.6" stroke="var(--fur-line)" stroke-width="1.9" fill="none" clip-path="url(#eyeB${side})" opacity="0"/>`;
      const arm = sx => `M${sx * 28},36 Q${sx * 38},58 ${sx * 17},66`;
      const plush = `<g class="item" data-item="plush"><g transform="translate(38 42) rotate(-64) scale(.9)">${fishSvg()}</g></g>`;
      return `<defs>
          <clipPath id="eyeL"><ellipse cx="-13" cy="-5" rx="5.2" ry="6.2"/></clipPath><clipPath id="eyeR"><ellipse cx="13" cy="-5" rx="5.2" ry="6.2"/></clipPath>
          <clipPath id="eyeBL"><ellipse cx="-13" cy="-5" rx="6.4" ry="7.4"/></clipPath><clipPath id="eyeBR"><ellipse cx="13" cy="-5" rx="6.4" ry="7.4"/></clipPath>
          <clipPath id="pjClip"><ellipse cx="0" cy="50" rx="35" ry="30"/></clipPath>
        </defs>
        <g id="bearIn">
        <g id="torso">
          <ellipse cx="0" cy="50" rx="35" ry="30" fill="var(--fur)" stroke="var(--fur-line)" stroke-width="2.4"/>
          <ellipse cx="0" cy="57" rx="19" ry="17" fill="var(--muzzle)"/>
          <g class="item" data-item="pj">
            <ellipse cx="0" cy="50" rx="35" ry="30" fill="var(--pj)" stroke="var(--fur-line)" stroke-width="2.4"/>
            <g clip-path="url(#pjClip)" stroke="var(--pj-2)" stroke-width="4.6" opacity=".55"><path d="M-25,18 V84 M-13,18 V84 M13,18 V84 M25,18 V84"/></g>
            <path d="M-15,24 Q0,41 15,24" fill="none" stroke="var(--pj-2)" stroke-width="5.5" stroke-linecap="round"/>
            <circle cx="0" cy="45" r="2.5" fill="var(--pj-2)"/><circle cx="0" cy="56" r="2.5" fill="var(--pj-2)"/>
          </g>
          ${plush}
          <path d="${arm(-1)}" stroke="var(--fur-line)" stroke-width="18.5" fill="none" stroke-linecap="round"/><path d="${arm(1)}" stroke="var(--fur-line)" stroke-width="18.5" fill="none" stroke-linecap="round"/>
          <path d="${arm(-1)}" stroke="var(--fur)" stroke-width="13.6" fill="none" stroke-linecap="round"/><path d="${arm(1)}" stroke="var(--fur)" stroke-width="13.6" fill="none" stroke-linecap="round"/>
          <g class="item" data-item="pj"><path d="${arm(-1)}" stroke="var(--pj)" stroke-width="13.6" fill="none" stroke-linecap="round"/><path d="${arm(1)}" stroke="var(--pj)" stroke-width="13.6" fill="none" stroke-linecap="round"/></g>
        </g>
        <g id="head">
          <circle cx="-27" cy="-25" r="12.5" fill="var(--fur)" stroke="var(--fur-line)" stroke-width="2.4"/><circle cx="-27" cy="-25" r="6.5" fill="var(--ear)"/>
          <circle cx="27" cy="-25" r="12.5" fill="var(--fur)" stroke="var(--fur-line)" stroke-width="2.4"/><circle cx="27" cy="-25" r="6.5" fill="var(--ear)"/>
          <ellipse cx="0" cy="0" rx="36" ry="33" fill="var(--fur)" stroke="var(--fur-line)" stroke-width="2.4"/>
          <ellipse cx="-22" cy="8" rx="6.2" ry="4" fill="#ff8f8f" opacity=".45"/><ellipse cx="22" cy="8" rx="6.2" ry="4" fill="#ff8f8f" opacity=".45"/>
          <ellipse cx="0" cy="12" rx="15.5" ry="11.5" fill="var(--muzzle)"/>
          <g id="yawnG" opacity="0"><ellipse cx="0" cy="18" rx="6.6" ry="8.2" fill="#6b2626"/><ellipse cx="0" cy="22.6" rx="4" ry="2.6" fill="#e98a8a"/></g>
          <path d="M-6,5 Q0,1.5 6,5 Q6.5,9.5 0,11 Q-6.5,9.5 -6,5Z" fill="#3b2618"/><ellipse cx="-2" cy="4.6" rx="2" ry="1" fill="#fff" opacity=".5"/>
          <path id="mouth" d="M0,11 V13.5 M-5.5,14 Q-2.8,17.4 0,13.5 Q2.8,17.4 5.5,14" stroke="#3b2618" stroke-width="1.8" fill="none" stroke-linecap="round"/>
          <g id="eyesOpen">${eye(-13, 'L')}${eye(13, 'R')}</g>
          <g id="eyesShut" style="display:none"><path d="M-18.6,-5 Q-13,0.6 -7.4,-5 M7.4,-5 Q13,0.6 18.6,-5" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
          <g class="item" data-item="cap">
            <path d="M25,-21 C27,-46 8,-62 -12,-62 C-30,-62 -44,-50 -50,-30 C-44,-36 -36,-42 -26,-40 C-28,-33 -28,-27 -26,-22 Q0,-30 25,-21Z" fill="var(--cap)" stroke="var(--fur-line)" stroke-width="2" stroke-linejoin="round"/>
            <path d="M28,-36 Q0,-48 -40,-42 M18,-52 Q-6,-62 -46,-50" stroke="var(--cap-2)" stroke-width="5" fill="none" clip-path="url(#capFill)"/>
            <path d="M-28,-18 Q0,-31 28,-20" stroke="var(--fur-line)" stroke-width="10" fill="none" stroke-linecap="round"/>
            <path d="M-28,-18 Q0,-31 28,-20" stroke="#fff8ee" stroke-width="7" fill="none" stroke-linecap="round"/>
            <circle cx="-50" cy="-29" r="7" fill="#fff8ee" stroke="var(--fur-line)" stroke-width="1.8"/>
          </g>
        </g>
        </g>`;
    }
    // A stuffed salmon, facing left, about 52 long.
    function fishSvg() {
      return `<path d="M14,0 L26,-9 Q22,0 26,9Z" fill="#e7806a" stroke="#b0503c" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="0" cy="0" rx="17" ry="9.5" fill="#f59c80" stroke="#b0503c" stroke-width="1.8"/>
        <path d="M-14,3 Q0,10 14,3 Q0,7 -14,3Z" fill="#ffd2c0"/>
        <path d="M-2,-9 Q4,-15 9,-8" fill="#e7806a" stroke="#b0503c" stroke-width="1.4"/>
        <path d="M5,-7.5 V7.5" stroke="#b0503c" stroke-width="1.1" stroke-dasharray="2 2"/>
        <circle cx="-9" cy="-2" r="2.6" fill="#3b2618"/><circle cx="-8.2" cy="-2.8" r=".8" fill="#fff"/>
        <path d="M-15,2.4 q2,2 4,0" stroke="#3b2618" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <ellipse cx="-6" cy="3.4" rx="2.4" ry="1.4" fill="#ff7a8a" opacity=".55"/>`;
    }
    function sheepSvg() {
      const wool = [[-6, -9, 5], [-1, -12, 5.5], [5, -10, 5], [0, -6, 5.5], [-5, -5, 4.5], [6, -5, 4.5]];
      return `<path d="M-6,-4 V0 M-2,-4 V0 M3,-4 V0 M7,-4 V0" stroke="#3d3340" stroke-width="2" stroke-linecap="round"/>
        ${wool.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + .9}" fill="#cfc6dc"/>`).join('')}${wool.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}
        <ellipse cx="10.5" cy="-10" rx="3.8" ry="4.4" fill="#3d3340"/><ellipse cx="8.4" cy="-13.2" rx="2.4" ry="1.2" fill="#3d3340" transform="rotate(-30 8.4 -13.2)"/><circle cx="11.6" cy="-11" r=".9" fill="#fff"/>`;
    }
    function jumpFish() {
      return `<g transform="translate(0 -8) scale(-.62 .62)">${fishSvg()}</g>`;
    }

    // ---- Drawing: the room ----
    function garlandSvg() {
      const G = S.goal, x0 = 166, x1 = L.gEnd, y0 = 8, sag = 10;
      const yAt = x => { const u = (x - x0) / (x1 - x0); return y0 + sag * 4 * u * (1 - u); };
      const sp = (x1 - x0) / G, r = clamp(sp * .36, 2.6, 8);
      let o = `<path d="M${x0},${y0} Q${n1((x0 + x1) / 2)},${y0 + sag * 2} ${n1(x1)},${y0}" fill="none" stroke="var(--string)" stroke-width="1.6"/>
        <circle cx="${x0}" cy="${y0}" r="2.4" fill="var(--wood-2)"/><circle cx="${n1(x1)}" cy="${y0}" r="2.4" fill="var(--wood-2)"/>`;
      for (let k = 1; k <= G; k++) {
        const x = x0 + sp * (k - .5), y = yAt(x) + 2 + r, rot = (k % 2 ? -1 : 1) * 9;
        o += `<g class="st" data-k="${k}" transform="translate(${n1(x)} ${n1(y)}) rotate(${rot})">
          <line y1="${n1(-r - 2.4)}" y2="${n1(-r * .5)}" stroke="var(--string)" stroke-width="1"/>
          <path d="${starD(r)}" fill="var(--star-off)" stroke="var(--star-edge-off)" stroke-width="${n1(r * .14)}" stroke-linejoin="round"/>
          <g class="on" opacity="0" style="animation-delay:${n1(-k * .37)}s"><circle r="${n1(r * 2.2)}" fill="url(#starGlow)"/><path d="${starD(r)}" fill="var(--star-on)" stroke="var(--star-edge)" stroke-width="${n1(r * .14)}" stroke-linejoin="round"/></g></g>`;
      }
      return o;
    }
    function shelfSvg() {
      const books = [[48, 15, '#e86a73'], [56, 18, '#6f95de'], [63, 13, '#ffcc33'], [70, 17, '#5fae6a'], [78, 15, '#b08ad8'], [85, 19, '#f39a5c']];
      return `<g id="shelf">
        <rect x="40" y="176" width="92" height="57" rx="4" fill="var(--wood)" stroke="var(--wood-line)" stroke-width="2"/>
        <rect x="45" y="182" width="82" height="20" rx="2" fill="var(--wood-2)"/><rect x="45" y="207" width="82" height="20" rx="2" fill="var(--wood-2)"/>
        ${books.map(([x, hh, c]) => `<rect x="${x}" y="${202 - hh}" width="6.4" height="${hh}" rx="1" fill="${c}"/>`).join('')}
        <rect x="96" y="194" width="18" height="8" rx="1.5" fill="#6f95de" transform="rotate(-8 105 198)"/>
        <circle cx="62" cy="219" r="7.5" fill="#e86a73"/><path d="M55,219 Q62,213 69,219 M55,219 Q62,225 69,219" stroke="#fff" stroke-width="1.6" fill="none"/>
        <rect x="84" y="213" width="12" height="12" rx="2" fill="#ffcc33"/><rect x="98" y="215" width="10" height="10" rx="2" fill="#5fae6a"/><rect x="90" y="203" width="10" height="10" rx="2" fill="#b08ad8" opacity="0"/>
        <rect x="37" y="173" width="98" height="6" rx="2.5" fill="var(--wood-hi)" stroke="var(--wood-line)" stroke-width="2"/>
      </g>`;
    }
    function bedBackSvg() {
      return `<path d="M174,206 V112 Q280,60 386,112 V206Z" fill="var(--wood)" stroke="var(--wood-line)" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M188,206 V119 Q280,76 372,119 V206Z" fill="var(--wood-hi)" opacity=".5"/>
        <path d="M206,129 a8.5,8.5 0 1,0 9,-11 a6.5,6.5 0 1,1 -9,11Z" fill="var(--wood-2)" opacity=".85"/>
        <path transform="translate(354 126)" d="${starD(7)}" fill="var(--wood-2)" opacity=".85"/>
        <rect x="158" y="98" width="16" height="144" rx="5" fill="var(--wood-2)" stroke="var(--wood-line)" stroke-width="2"/><circle cx="166" cy="93" r="8.5" fill="var(--wood-2)" stroke="var(--wood-line)" stroke-width="2"/>
        <rect x="386" y="98" width="16" height="144" rx="5" fill="var(--wood-2)" stroke="var(--wood-line)" stroke-width="2"/><circle cx="394" cy="93" r="8.5" fill="var(--wood-2)" stroke="var(--wood-line)" stroke-width="2"/>
        <path d="M220,136 Q216,130 224,128 Q280,120 336,128 Q344,130 340,136 Q346,156 340,176 Q344,184 336,184 Q280,190 224,184 Q216,184 220,176 Q214,156 220,136Z" fill="var(--pillow)" stroke="var(--pillow-2)" stroke-width="2.5"/>
        <path d="M232,141 Q280,134 328,141" stroke="var(--pillow-2)" stroke-width="2" fill="none" opacity=".8"/>`;
    }
    function quiltSvg() {
      let patches = '', stitches = '';
      const cols = ['var(--q1)', 'var(--q2)', 'var(--q3)', 'var(--q4)', 'var(--q5)'];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) patches += `<rect x="${160 + c * 40}" y="${140 + r * 18}" width="40" height="18" fill="${cols[(r * 2 + c) % 5]}"/>`;
      for (let c = 1; c < 6; c++) stitches += `M${160 + c * 40},140 V250 `;
      for (let r = 1; r < 6; r++) stitches += `M160,${140 + r * 18} H400 `;
      return `<path id="quiltShape" fill="var(--sheet)"/>
        <path d="M196,212 Q228,206 258,213 M300,214 Q334,207 364,214" stroke="var(--sheet-2)" stroke-width="2" fill="none" opacity=".8"/>
        <g class="item" data-item="quilt"><g clip-path="url(#quiltClip)">${patches}<path d="${stitches}" stroke="var(--stitch)" stroke-width="1.4" stroke-dasharray="3 2.6" fill="none"/>
          <path transform="translate(240 214)" d="M0,4 C-5,0 -6,-3 -3.6,-5 C-2,-6.2 -.6,-5.6 0,-4.4 C.6,-5.6 2,-6.2 3.6,-5 C6,-3 5,0 0,4Z" fill="#fff" opacity=".8"/>
          <path transform="translate(320 214)" d="${starD(5)}" fill="#fff" opacity=".8"/></g></g>
        <path id="quiltFold" fill="var(--sheet)" stroke="var(--sheet-2)" stroke-width="1.6"/>
        <path id="quiltEdge" fill="none" stroke="var(--sheet-2)" stroke-width="2.2"/>`;
    }
    function standSvg() {
      return `<rect x="402" y="179" width="68" height="55" rx="3" fill="var(--wood)" stroke="var(--wood-line)" stroke-width="2"/>
        <rect x="409" y="185" width="54" height="18" rx="2.5" fill="var(--wood-hi)" stroke="var(--wood-line)" stroke-width="1.6"/><circle cx="436" cy="194" r="2.6" fill="var(--wood-line)"/>
        <rect x="409" y="206" width="54" height="6" fill="#2a1a10" opacity=".75"/>
        <g id="mouseAwake">
          <circle cx="445" cy="200" r="3.9" fill="#a99e9e"/><circle cx="445" cy="200" r="2" fill="#f2b6c0"/><circle cx="455" cy="200" r="3.9" fill="#a99e9e"/><circle cx="455" cy="200" r="2" fill="#f2b6c0"/>
          <ellipse cx="450" cy="207" rx="6.6" ry="5.6" fill="#b8adad"/>
          <circle cx="447.7" cy="205.6" r="1.15" fill="#2b1a10"/><circle cx="452.3" cy="205.6" r="1.15" fill="#2b1a10"/><circle cx="450" cy="208.8" r="1.25" fill="#ff8fa0"/>
          <path d="M447,209 l-6,-1 M447,210 l-6,1.4 M453,209 l6,-1 M453,210 l6,1.4" stroke="#7a6e6e" stroke-width=".6"/>
        </g>
        <rect x="407" y="211" width="58" height="19" rx="2.5" fill="var(--wood-hi)" stroke="var(--wood-line)" stroke-width="1.6"/><circle cx="436" cy="220.5" r="2.6" fill="var(--wood-line)"/>
        <g id="mousePaws"><circle cx="446.5" cy="211.2" r="1.7" fill="#b8adad"/><circle cx="453.5" cy="211.2" r="1.7" fill="#b8adad"/></g>
        <g class="item" data-item="mouse">
          <ellipse cx="439" cy="209.4" rx="5" ry="2.6" fill="#fffaf3" stroke="#d9cbb8" stroke-width=".7"/>
          <circle cx="437.5" cy="202.6" r="2.9" fill="#a99e9e"/><circle cx="437.5" cy="202.6" r="1.5" fill="#f2b6c0"/>
          <ellipse cx="441" cy="206.6" rx="5.2" ry="4.3" fill="#b8adad"/>
          <path d="M439.2,206 q1.2,1.1 2.4,0" stroke="#2b1a10" stroke-width=".8" fill="none" stroke-linecap="round"/><circle cx="445.6" cy="207.6" r="1.1" fill="#ff8fa0"/>
          <path d="M443,209.6 H467 V222 Q463,224.4 459,222 Q455,224.4 451,222 Q447,224.4 443,222Z" fill="var(--q2)" stroke="#fff" stroke-width=".8"/>
          <path transform="translate(455 215.6)" d="M0,2.6 C-3.2,0 -4,-2 -2.4,-3.2 C-1.3,-4 -.4,-3.6 0,-2.8 C.4,-3.6 1.3,-4 2.4,-3.2 C4,-2 3.2,0 0,2.6Z" fill="#ff8fa0"/>
        </g>
        <path class="mz" d="M444,193 h4.4 l-4.4,4.4 h4.4" stroke="var(--z)" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="405" y="233" width="6" height="8" rx="1" fill="var(--wood-2)"/><rect x="461" y="233" width="6" height="8" rx="1" fill="var(--wood-2)"/>
        <rect x="398" y="174" width="76" height="7" rx="3" fill="var(--wood-hi)" stroke="var(--wood-line)" stroke-width="2"/>
        <g id="lamp">
          <ellipse cx="420" cy="174" rx="12" ry="3.4" fill="var(--wood-2)"/><rect x="418" y="150" width="4" height="24" fill="var(--wood-2)"/>
          <path d="M413,128 H427 L438,152 H402Z" fill="var(--shade-off)" stroke="var(--wood-line)" stroke-width="2" stroke-linejoin="round"/>
          <g class="item" data-item="lamp"><path d="M413,128 H427 L438,152 H402Z" fill="var(--shade-on)" stroke="var(--wood-line)" stroke-width="2" stroke-linejoin="round"/><ellipse cx="420" cy="152" rx="15" ry="2.6" fill="#fff6c8"/></g>
          <path d="M433,152 V160" stroke="var(--wood-line)" stroke-width="1"/><circle cx="433" cy="161" r="1.6" fill="var(--wood-line)"/>
        </g>
        <g class="item" data-item="milk">
          <path class="steam" d="M452,157 q-2.4,-3 0,-6 q2.4,-3 0,-6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>
          <path class="steam s2" d="M458.5,157 q-2.4,-3 0,-6 q2.4,-3 0,-6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>
          <path d="M463,164 q6,0 6,3.8 q0,3.8 -6,3.8" fill="none" stroke="#cdb796" stroke-width="2.2"/>
          <rect x="448" y="161" width="15" height="13.5" rx="2.5" fill="#fffdf8" stroke="#cdb796" stroke-width="1.6"/>
          <ellipse cx="455.5" cy="162.2" rx="6" ry="1.6" fill="#fff"/>
          <path transform="translate(455.5 168.6)" d="M0,2.6 C-3.2,0 -4,-2 -2.4,-3.2 C-1.3,-4 -.4,-3.6 0,-2.8 C.4,-3.6 1.3,-4 2.4,-3.2 C4,-2 3.2,0 0,2.6Z" fill="#ff8fa0"/>
        </g>`;
    }
    function rugSvg() {
      const slipper = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">
        <ellipse cx="-9" cy="-7.5" rx="2.5" ry="5.8" transform="rotate(-22 -9 -7.5)" fill="#fff7f2" stroke="#e2bfb5" stroke-width="1.2"/><ellipse cx="-9" cy="-7.5" rx="1.1" ry="3.6" transform="rotate(-22 -9 -7.5)" fill="#f7c4cc"/>
        <ellipse cx="-4.5" cy="-8.5" rx="2.5" ry="6" transform="rotate(8 -4.5 -8.5)" fill="#fff7f2" stroke="#e2bfb5" stroke-width="1.2"/><ellipse cx="-4.5" cy="-8.5" rx="1.1" ry="3.8" transform="rotate(8 -4.5 -8.5)" fill="#f7c4cc"/>
        <ellipse cx="0" cy="0" rx="14.5" ry="6.6" fill="#fff7f2" stroke="#e2bfb5" stroke-width="1.6"/>
        <ellipse cx="4.6" cy="-1.2" rx="7.2" ry="3.4" fill="#f1d6cf"/>
        <circle cx="-10" cy="-1.4" r="1" fill="#3b2618"/><circle cx="-13.2" cy=".6" r="1.1" fill="#ff8fa0"/></g>`;
      return `<ellipse cx="282" cy="262" rx="112" ry="17" fill="var(--rug)"/>
        <ellipse cx="282" cy="262" rx="96" ry="12.5" fill="none" stroke="var(--rug-2)" stroke-width="3" stroke-dasharray="6 5"/>
        <ellipse cx="282" cy="262" rx="68" ry="7.5" fill="var(--rug-2)" opacity=".45"/>
        <g class="item" data-item="slippers">${slipper(262, 262, -6)}${slipper(296, 265, 4)}</g>`;
    }
    function dreamSvg() {
      const D = L.dream, k = D.k, cx = D.cx, cy = D.cy;
      // A puffy cloud: arcs around an ellipse.
      const n = 14, pts = [];
      for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n - Math.PI / 2; pts.push([cx + Math.cos(a) * D.rx, cy + Math.sin(a) * D.ry]); }
      let d = `M${n1(pts[0][0])},${n1(pts[0][1])}`;
      for (let i = 0; i < n; i++) { const p = pts[(i + 1) % n], q = pts[i], r = Math.hypot(p[0] - q[0], p[1] - q[1]) * .62; d += ` A${n1(r)},${n1(r)} 0 0 1 ${n1(p[0])},${n1(p[1])}`; }
      d += 'Z';
      const tiny = [[12, 8, 2.4], [104, 10, 2.8], [80, 4, 1.8], [30, 20, 1.6], [116, 26, 1.8]].map(([x, y, r]) => `<path transform="translate(${x} ${y})" d="${sparkD(r * 1.6)}" fill="#fff"/>`).join('');
      const jumper = (art, i, rx, ry) => `<g transform="translate(0 40)"><g class="jx" style="animation-delay:${n1(-i * 1.4)}s" transform="translate(${rx} 0)"><g class="jy" style="animation-delay:${n1(-i * 1.4)}s" transform="translate(0 ${ry})">${art}</g></g></g>`;
      return `<path id="cloud" d="${d}" fill="var(--dream)" stroke="var(--dream-edge)" stroke-width="2.4" stroke-linejoin="round"/>
        <g clip-path="url(#dreamClip)"><g transform="translate(${n1(cx - 60 * k)} ${n1(cy - 27 * k)}) scale(${n1(k)})">
          <rect x="-40" y="-30" width="200" height="110" fill="var(--dream-sky)"/>${tiny}
          <path d="M-40,41 Q20,33 60,37 Q100,41 160,33 V90 H-40Z" fill="var(--dream-hill)"/>
          <rect x="46" y="25" width="28" height="3" rx="1" fill="#fff" stroke="#bda98e" stroke-width=".8"/><rect x="46" y="32" width="28" height="3" rx="1" fill="#fff" stroke="#bda98e" stroke-width=".8"/>
          <rect x="51" y="22" width="3.4" height="18" rx="1" fill="#fff" stroke="#bda98e" stroke-width=".8"/><rect x="66" y="22" width="3.4" height="18" rx="1" fill="#fff" stroke="#bda98e" stroke-width=".8"/>
          ${jumper(sheepSvg(), 0, 60, -20)}${jumper(sheepSvg(), 1, 22, 0)}${jumper(jumpFish(), 2, 100, -6)}
        </g></g>`;
    }
    function zzzSvg() {
      const Z = L.dream.zs;
      return Z.map(([x, y, r], i) => `<g transform="translate(${n1(x)} ${n1(y)})"><g class="zz" style="animation-delay:${n1(-i * 1.1)}s"><path d="M${-r},${-r} H${r} L${-r},${r} H${r}" stroke="var(--dream)" stroke-width="${n1(r * .9)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${-r},${-r} H${r} L${-r},${r} H${r}" stroke="var(--z)" stroke-width="${n1(r * .45)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`).join('');
    }
    function build() {
      const { w, h: hh, s, ox, oy } = L, floorY = oy + FY * s;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      let boards = '';
      for (let i = 0, y = floorY + 14 * s; y < hh; i++, y += (14 + i * 7) * s) {
        boards += `M0,${n1(y)} H${w} `;
        for (let x = ((i % 2) * 60 + 20) * s + ox % (120 * s); x < w; x += 120 * s) boards += `M${n1(x)},${n1(y)} v${n1((14 + (i + 1) * 7) * s)} `;
      }
      const sk = L.sky;
      svg.innerHTML = `<defs>
          <pattern id="paper" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="translate(${n1(ox)} ${n1(oy)}) scale(${n1(s)})">
            <path transform="translate(11 11)" d="${starD(3)}" fill="var(--paper-dot)"/><circle cx="33" cy="33" r="2" fill="var(--paper-dot)"/></pattern>
          <radialGradient id="lampGlow"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".9"/><stop offset=".5" style="stop-color:var(--glow)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
          <radialGradient id="starGlow"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop id="sky0" offset="0"/><stop id="sky1" offset=".62"/><stop id="sky2" offset="1"/></linearGradient>
          <clipPath id="skyClip"><rect x="8" y="8" width="88" height="84" rx="2"/></clipPath>
          <clipPath id="quiltClip"><path id="quiltClipPath"/></clipPath>
          <clipPath id="capFill"><path d="M25,-21 C27,-46 8,-62 -12,-62 C-30,-62 -44,-50 -50,-30 C-44,-36 -36,-42 -26,-40 C-28,-33 -28,-27 -26,-22 Q0,-30 25,-21Z"/></clipPath>
          <clipPath id="dreamClip"><ellipse cx="${n1(L.dream.cx)}" cy="${n1(L.dream.cy)}" rx="${n1(L.dream.rx + 1)}" ry="${n1(L.dream.ry + 1)}"/></clipPath>
        </defs>
        <rect width="${w}" height="${n1(floorY)}" fill="var(--wall)"/><rect width="${w}" height="${n1(floorY)}" fill="url(#paper)"/>
        <rect y="${n1(floorY)}" width="${w}" height="${n1(hh - floorY)}" fill="var(--floor)"/>
        <path d="${boards}" stroke="var(--floor-line)" stroke-width="${n1(Math.max(1, s * 1.2))}" fill="none"/>
        <rect y="${n1(floorY - 7 * s)}" width="${w}" height="${n1(7 * s)}" fill="var(--base)"/>
        <g id="sky" transform="translate(${n1(sk.x)} ${n1(sk.y)}) scale(${n1(sk.k)})">${skySvg()}</g>
        <g id="scene" transform="translate(${n1(ox)} ${n1(oy)}) scale(${n1(s)})">
          ${L.mode === 'full' ? shelfSvg() : ''}
          <g id="glowG" opacity="0"><circle cx="420" cy="146" r="68" fill="url(#lampGlow)"/><ellipse cx="420" cy="176" rx="30" ry="4" fill="var(--glow)" opacity=".5"/></g>
          <g id="garland">${garlandSvg()}</g>
          ${bedBackSvg()}
          <g id="bear" transform="translate(280 122)">${bearSvg()}</g>
          <g id="quiltG">${quiltSvg()}</g>
          <g id="bookWrap" transform="translate(280 186)"><g id="bookOpen" class="item" data-item="book">
            <path d="M-27,-11 Q-13,-15 0,-10 Q13,-15 27,-11 V13 Q13,9 0,14 Q-13,9 -27,13Z" fill="var(--book)" stroke="var(--book-2)" stroke-width="1.6"/>
            <path d="M-24,-10 Q-12,-13 0,-8 V11 Q-12,7 -24,10Z" fill="#fffaf0"/><path d="M24,-10 Q12,-13 0,-8 V11 Q12,7 24,10Z" fill="#fff4e2"/>
            <path d="M-20,-5 Q-12,-7 -4,-4 M-20,0 Q-12,-2 -4,1 M-20,5 Q-12,3 -4,6" stroke="#c9b59a" stroke-width="1.2" fill="none"/>
            <path transform="translate(12 1)" d="${starD(5)}" fill="#ffcc33"/><path d="M0,-8 V12" stroke="#d9c7ad" stroke-width="1"/></g></g>
          <g id="bookShut" opacity="0" transform="translate(356 205) rotate(-8)"><rect x="-14" y="-9" width="28" height="18" rx="2" fill="var(--book)" stroke="var(--book-2)" stroke-width="1.6"/><rect x="11" y="-8" width="2.4" height="16" fill="#fffaf0"/><path transform="translate(-1 0)" d="${starD(5)}" fill="#ffcc33"/></g>
          <g id="paws">${['L', 'R'].map(sd => `<g id="paw${sd}"><circle r="8.2" fill="var(--fur)" stroke="var(--fur-line)" stroke-width="2.2"/><ellipse cx="0" cy="2.2" rx="4.2" ry="3" fill="var(--muzzle)" opacity=".85"/></g>`).join('')}</g>
          <g id="plushLie" opacity="0"><g transform="translate(338 151) rotate(-10)">${fishSvg()}</g></g>
          <rect x="158" y="222" width="244" height="13" rx="3" fill="var(--wood-2)" stroke="var(--wood-line)" stroke-width="2"/><path d="M164,225.5 H396" stroke="var(--wood-hi)" stroke-width="1.6" opacity=".7"/>
          ${standSvg()}
          ${rugSvg()}
          <g id="zzz" opacity="0">${zzzSvg()}</g>
          <g id="dream" opacity="0">${dreamSvg()}</g>
        </g>
        <g id="fx"></g>`;
      E = {};
      ['sky0', 'sky1', 'sky2', 'hill1', 'hill2', 'sun', 'moon', 'moonFace', 'houseWin', 'bear', 'bearIn', 'torso', 'head', 'eyesOpen', 'eyesShut', 'lidL', 'lidR', 'lineL', 'lineR',
        'mouth', 'yawnG', 'quiltG', 'quiltShape', 'quiltClipPath', 'quiltFold', 'quiltEdge', 'bookWrap', 'bookOpen', 'bookShut', 'paws', 'pawL', 'pawR', 'plushLie', 'glowG',
        'mouseAwake', 'mousePaws', 'zzz', 'dream', 'fx', 'garland'].forEach(id => { E[id] = svg.querySelector('#' + id); });
      E.skyStars = [...svg.querySelectorAll('.skyStar')];
      E.stars = [...svg.querySelectorAll('.st')];
    }

    // ---- Setting the picture to a moment ----
    function setQuilt(qt, qd) {
      const e = qt + 6, c = qt + 2 * qd - 6;
      const d = `M164,${n1(e)} Q280,${n1(c)} 396,${n1(e)} L398,231 Q280,238 162,231Z`;
      E.quiltShape.setAttribute('d', d); E.quiltClipPath.setAttribute('d', d); E.quiltEdge.setAttribute('d', d);
      E.quiltFold.setAttribute('d', `M164,${n1(e)} Q280,${n1(c)} 396,${n1(e)} L396.6,${n1(e + 11)} Q280,${n1(c + 11)} 163.4,${n1(e + 11)}Z`);
    }
    function setBearAt(P) {
      E.bear.setAttribute('transform', `translate(${n1(P.bx)} ${n1(P.by)}) rotate(${n1(P.br)})`);
      setQuilt(P.qt, P.qd);
      E.pawL.setAttribute('transform', `translate(${n1(P.pl[0])} ${n1(P.pl[1])})`);
      E.pawR.setAttribute('transform', `translate(${n1(P.pr[0])} ${n1(P.pr[1])})`);
    }
    function setLid(v) {
      curLid = v;
      const hh = clamp(v, 0, 1) * 12.6;
      ['L', 'R'].forEach(sd => {
        E['lid' + sd].setAttribute('height', n1(hh));
        E['line' + sd].setAttribute('transform', `translate(0 ${n1(hh)})`);
        E['line' + sd].setAttribute('opacity', v > .04 ? '1' : '0');
      });
    }
    function setSky(p) {
      skyP = p;
      [0, 1, 2].forEach(i => E['sky' + i].setAttribute('stop-color', ramp(SKY[i], p)));
      E.hill1.setAttribute('fill', ramp(HILL1, p)); E.hill2.setAttribute('fill', ramp(HILL2, p));
      E.sun.setAttribute('transform', `translate(52 ${n1(72 + 38 * clamp(p / .4, 0, 1))})`);
      const mk = clamp((p - .35) / .25, 0, 1);
      E.moon.setAttribute('transform', `translate(72 ${n1(37 - 11 * clamp((p - .35) / .65, 0, 1))})`);
      E.moon.setAttribute('opacity', n1(mk));
      E.skyStars.forEach((el, j) => el.setAttribute('opacity', n1(clamp((p - .28 - j * .08) / .1, 0, 1))));
      E.houseWin.setAttribute('fill', p >= .5 ? '#ffd56b' : '#6b5a4a');
    }
    function setStars(n) {
      litStars = n;
      E.stars.forEach(el => { const on = el.querySelector('.on'); on.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); }); on.setAttribute('opacity', +el.dataset.k <= n ? '1' : '0'); });
    }
    function itemEls(id) { return svg.querySelectorAll(`[data-item="${id}"]`); }
    function setItems(n) {
      shownItems = n;
      ITEMS.forEach((id, i) => itemEls(id).forEach(el => { el.style.opacity = i < n ? '1' : '0'; }));
      setLamp(); setMouse();
    }
    function setLamp() { E.glowG.style.opacity = itemOn('lamp') ? (lying ? '.62' : '.9') : '0'; }
    function setMouse() { const on = itemOn('mouse'); E.mouseAwake.style.opacity = on ? '0' : '1'; E.mousePaws.style.opacity = on ? '0' : '1'; }
    function setPose(lie) {
      lying = lie;
      setBearAt(lie ? POSE.lie : POSE.sit);
      E.torso.style.opacity = lie ? '0' : '1';
      E.bookWrap.style.display = lie ? 'none' : '';
      E.bookShut.style.opacity = lie && itemOn('book') ? '1' : '0';
      E.plushLie.style.opacity = lie && itemOn('plush') ? '1' : '0';
      E.zzz.style.opacity = lie ? '1' : '0';
      E.dream.style.opacity = lie ? '1' : '0';
      E.eyesOpen.style.display = lie ? 'none' : '';
      E.eyesShut.style.display = lie ? '' : 'none';
      E.moonFace.setAttribute('opacity', lie ? '1' : '0');
      svg.classList.toggle('asleep', lie);
      setLamp();
    }
    function setSleepy() {
      const G1 = S.goal - 1;
      svg.classList.toggle('sleepy', !lying && S.count > 0 && S.count / G1 >= .66);
    }
    function drawStatic() {
      run++; hold = naming = false;
      if (tw) { tw.cancel(); tw = null; }
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
      E.fx.innerHTML = '';
      const k = S.count;
      setItems(itemsAt(k));
      setStars(k);
      setPose(k === S.goal);
      setLid(lidAt(k));
      setSky(k / S.goal);
      setSleepy();
      syncRow();
      if (k === S.goal) C.showAgain(0);
    }

    // ---- The count and the words at the goal ----
    const mctx = document.createElement('canvas').getContext('2d');
    const textW = str => { mctx.font = `800 100px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width / 100; };
    // A card in the bottom row. Words that would be too small on one line take two.
    function pill(el, str, maxW, wrap, hh = Math.round(L.rowH * .82)) {
      const padX = hh * .42, room = maxW - padX * 2 - 4;
      let text = str, lines = 1, fs = Math.min(hh * .6, room / Math.max(.5, textW(str)));
      const parts = str.split(' ');
      if (wrap && fs < hh * .4 && parts.length > 1) {
        let best = null;
        for (let i = 1; i < parts.length; i++) {
          const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' '), wMax = Math.max(textW(a), textW(b));
          if (!best || wMax < best.wMax) best = { a, b, wMax };
        }
        const fs2 = Math.min(hh * .4, room / best.wMax);
        if (fs2 > fs * 1.25) { fs = fs2; text = best.a + '\n' + best.b; lines = 2; }
      }
      el.textContent = text;
      if (fs < 9) return fs;
      Object.assign(el.style, { height: hh + 'px', padding: `0 ${n1(padX)}px`, fontSize: n1(fs) + 'px', maxWidth: Math.round(maxW) + 'px',
        whiteSpace: lines > 1 ? 'pre' : 'nowrap', lineHeight: lines > 1 ? '1.08' : '1', textAlign: 'center', borderRadius: lines > 1 ? n1(hh * .34) + 'px' : '' });
      L.lines = lines;
      return fs;
    }
    function syncRow() {
      const atGoal = S.count === S.goal && !hold, gap = L.gap;
      countEl.hidden = atGoal;
      if (!atGoal) pill(countEl, t('of', { n: S.count, goal: S.goal }), L.w - (L.btn + gap + 10) * 2);
      // The words at the goal sit between the buttons, or on their own line above them in a tall window.
      // Centered in the window when they fit full size; otherwise centered in the room between the two buttons.
      const words = naming ? t('bedtime.dreams') : C.reward(), own = L.wl > 0, hh = Math.round(own ? L.wl * .86 : L.rowH * .82);
      const left = gap + L.btn + 10, right = gap + C.againWidth() + 10;
      let room = own ? L.w - L.side * 2 : L.w - Math.max(left, right) * 2, padL = 0, padR = 0;
      if (!own && textW(words) * hh * .6 + hh * .84 + 4 > room) { room = L.w - left - right; padL = left; padR = right; }
      Object.assign(wrow.style, { paddingLeft: padL + 'px', paddingRight: padR + 'px' });
      let show = atGoal && room >= 90 && L.rowH >= 22;
      if (show) show = pill(wordsEl, words, room, true, hh) >= 11;
      wordsEl.hidden = !show;
      C.banner(atGoal && !naming && !show);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const rowH = Math.round(clamp(Math.max(hh * .12, btn * .94), 18, 96));
      const pad = Math.round(clamp(hh * .02, 2, 12)), side = Math.round(clamp(w * .02, 4, 16));
      let bottom = hh - rowH - Math.round(pad * .5);
      const A = { x: side, y: pad, w: w - side * 2 };
      A.h = bottom - A.y;
      let mode = 'full', s = Math.min(A.w / W0, A.h / H0), ox, oy, sky, wl = 0;
      const coreS = Math.min(A.w / CORE.w, A.h / H0), coreSpare = A.h - H0 * coreS;
      if (A.w / A.h < 1.25 && coreSpare >= Math.max(100, A.h * .22)) {
        // Tall: the bed fills the width, the window hangs above it, and the goal words get their own line.
        mode = 'tall';
        wl = Math.round(rowH * .9);
        bottom -= wl; A.h -= wl;
      }
      if (mode === 'full') {
        ox = A.x + (A.w - W0 * s) / 2; oy = bottom - H0 * s;
        sky = { x: ox + 30 * s, y: oy + 40 * s, k: s };
      } else {
        s = Math.min(A.w / CORE.w, A.h / H0);
        ox = A.x + (A.w - CORE.w * s) / 2 - CORE.x * s; oy = bottom - H0 * s;
        const spare = oy + 2 * s - A.y, k = Math.min(A.w * .62 / 166, spare * .84 / 129);
        sky = { x: A.x + A.w / 2 - 52 * k, y: A.y + spare / 2 - 49.5 * k, k };
      }
      const gEnd = Math.min(474, (w - 6 - ox) / s);
      // The dream cloud, up and right of the bear, under the star lights and over the lamp.
      const top = 38, right = Math.min(472, (w - 4 - ox) / s), left = 330, bot = 116;
      const D = { cx: (left + right) / 2, cy: (top + bot) / 2, rx: (right - left) / 2 - 6, ry: (bot - top) / 2 - 6 };
      D.k = Math.min(D.rx * 2 / 120, D.ry * 2 / 52);
      D.zs = [[322, 124, 3], [331, 113, 3.8], [341, 102.5, 4.6]];
      L = { w, h: hh, btn, gap, rowH, pad, side, wl, s, ox, oy, mode, sky, gEnd, dream: D };
      row.style.height = rowH + 'px';
      Object.assign(wrow.style, { height: (wl || rowH) + 'px', bottom: (wl ? rowH : 0) + 'px' });
      win.style.setProperty('--btn-bottom', Math.max(0, (rowH - btn) / 2) + 'px');
      build();
      drawStatic();
    }

    // ---- Sounds: music box notes, a yawn, and a lullaby ----
    const MEL = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const plink = k => { const p = k / S.goal; C.snd.bell(MEL[(k - 1) % MEL.length] * (k > MEL.length ? .5 : 1), { vol: .07 - .03 * p, dur: 1.3 }); C.snd.tone({ f: 380, f2: 560, dur: .08, vol: .03, type: 'triangle' }); };
    const unplink = () => C.snd.tone({ f: 620, f2: 410, dur: .16, vol: .045, type: 'triangle' });
    const yawnSnd = () => { C.snd.tone({ f: 340, f2: 170, glide: .9, dur: 1, vol: .07, type: 'triangle', lp: 900, attack: .18 }); C.snd.noise({ type: 'lowpass', freq: 900, freq2: 280, dur: 1, vol: .028, attack: .25 }); };
    const click = () => { C.snd.noise({ freq: 3200, q: 4, dur: .03, vol: .06 }); C.snd.tone({ f: 1900, dur: .03, vol: .025 }); };
    const rustle = () => C.snd.noise({ freq: 1800, q: .6, dur: .6, vol: .03, attack: .12 });
    const snore = (at = 0) => { C.snd.noise({ type: 'lowpass', freq: 360, dur: 1.3, vol: .045, attack: .6, at }); C.snd.tone({ f: 880, f2: 700, dur: .7, vol: .012, at: at + 1.3, attack: .1 }); };
    function lullaby() {
      [[659.25, 0], [783.99, .42], [880, .84], [783.99, 1.26], [659.25, 1.68], [587.33, 2.3], [523.25, 2.72]].forEach(([f, at]) => C.snd.bell(f, { at, vol: .06, dur: 1.8 }));
      C.snd.tone({ f: 261.63, dur: 2.4, vol: .028, attack: .4 });
      C.snd.tone({ f: 196, at: 1.7, dur: 2.6, vol: .028, attack: .4 });
    }
    const wakeSnd = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.tone({ f, dur: .16, vol: .06, at: i * .07, type: 'triangle' }));

    // ---- Moving ----
    const winRect = () => win.getBoundingClientRect();
    function sparkle(el, n = 5) {
      if (S.rm || !el) return;
      const wr = winRect(), r = el.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2 - wr.left, cy = r.top + r.height / 2 - wr.top, R = Math.max(r.width, r.height) * .5 + 6 * L.s;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * .8, sz = (3.2 + (i % 3) * 1.1) * L.s;
        const p = svgEl('path', { d: sparkD(sz), fill: '#ffd34d', transform: `translate(${n1(cx)} ${n1(cy)})` });
        E.fx.appendChild(p);
        p.animate([{ transform: `translate(${n1(cx)}px, ${n1(cy)}px) scale(.2)`, opacity: 0 },
          { transform: `translate(${n1(cx + Math.cos(a) * R)}px, ${n1(cy + Math.sin(a) * R)}px) scale(1)`, opacity: 1, offset: .5 },
          { transform: `translate(${n1(cx + Math.cos(a) * R * 1.3)}px, ${n1(cy + Math.sin(a) * R * 1.3)}px) scale(.3)`, opacity: 0 }], { duration: 720, easing: 'ease-out' }).onfinish = () => p.remove();
      }
    }
    function reveal(i, delay) {
      const id = ITEMS[i];
      shownItems = Math.max(shownItems, i + 1);
      itemEls(id).forEach(el => {
        el.getAnimations().forEach(a => a.cancel());
        el.style.opacity = '1';
        if (S.rm || id === 'pj') el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: S.rm ? 260 : 420, delay, fill: 'backwards' });
        else if (id === 'quilt') { el.style.transformOrigin = '50% 0'; el.animate([{ transform: 'scaleY(.12)', opacity: 0 }, { transform: 'scaleY(1.05)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 600, delay, easing: 'ease-out', fill: 'backwards' }); }
        else el.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.16)', opacity: 1, offset: .6 }, { transform: 'scale(.96)', offset: .82 }, { transform: 'none' }], { duration: 540, delay, easing: 'ease-out', fill: 'backwards' });
      });
      if (id === 'lamp') { E.glowG.style.opacity = '.9'; E.glowG.animate([{ opacity: 0 }, { opacity: .9 }], { duration: S.rm ? 260 : 500, delay, fill: 'backwards' }); setTimeout(click, delay); }
      if (id === 'mouse') { setMouse(); [E.mouseAwake, E.mousePaws].forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay, fill: 'backwards' })); }
      if (!S.rm) { const el = itemEls(id)[id === 'pj' ? 0 : itemEls(id).length - 1]; setTimeout(() => sparkle(el, id === 'mouse' ? 3 : 5), delay + 120); }
    }
    function conceal(i) {
      const id = ITEMS[i];
      shownItems = Math.min(shownItems, i);
      itemEls(id).forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.opacity = '0'; el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240 }); });
      if (id === 'lamp') { E.glowG.style.opacity = '0'; E.glowG.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 240 }); }
      if (id === 'mouse') { setMouse(); [E.mouseAwake, E.mousePaws].forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 })); }
    }
    function lightStar(k, delay = 0) {
      const el = E.stars[k - 1]; if (!el) return;
      litStars = Math.max(litStars, k);
      const on = el.querySelector('.on');
      on.setAttribute('opacity', '1');
      if (S.rm) on.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay, fill: 'backwards' });
      else on.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 560, delay, easing: 'ease-out', fill: 'backwards' });
    }
    function dimStar(k) {
      const el = E.stars[k - 1]; if (!el) return;
      litStars = Math.min(litStars, k - 1);
      const on = el.querySelector('.on');
      on.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
      on.setAttribute('opacity', '0');
      on.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 });
    }
    function yawn(ms = 1000) {
      if (S.rm || lying) return;
      E.yawnG.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 1, transform: 'scale(1.06)', offset: .72 }, { opacity: 0, transform: 'scale(.2)' }], { duration: ms, easing: 'ease-in-out' });
      E.mouth.animate([{ opacity: 1 }, { opacity: 0, offset: .18 }, { opacity: 0, offset: .82 }, { opacity: 1 }], { duration: ms });
      E.eyesOpen.animate([{ transform: 'none' }, { transform: 'scaleY(.18)', offset: .3 }, { transform: 'scaleY(.18)', offset: .72 }, { transform: 'none' }], { duration: ms, easing: 'ease-in-out' });
      E.head.animate([{ transform: 'none' }, { transform: 'rotate(-5deg) translateY(-2px)', offset: .4 }, { transform: 'rotate(-5deg) translateY(-2px)', offset: .7 }, { transform: 'none' }], { duration: ms, easing: 'ease-in-out' });
      yawnSnd();
    }
    function hop() {
      if (S.rm) return;
      E.bearIn.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.03, .97)', offset: .35 }, { transform: 'translateY(0) scale(.98, 1.02)', offset: .7 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
    }
    function stepTo(from, to) {
      const n0 = itemsAt(from), n1v = itemsAt(to), up = to > from;
      hold = false;
      if (tw) { tw.cancel(); tw = null; }
      const l0 = curLid, l1 = lidAt(to), p0 = skyP, p1 = to / S.goal;
      if (up) {
        for (let i = n0; i < n1v; i++) reveal(i, (i - n0) * 150);
        lightStar(to);
        plink(to);
        if (yawnAt(to) && !S.rm) { const g = C.gen(); setTimeout(() => { if (g === C.gen()) yawn(950); }, 520); }
      } else {
        for (let i = n1v; i < n0; i++) conceal(i);
        dimStar(from);
        unplink();
      }
      if (S.rm) { setLid(l1); setSky(p1); }
      else tw = C.tween(650, e => { setLid(l0 + (l1 - l0) * e); setSky(p0 + (p1 - p0) * e); });
      setSleepy();
      syncRow();
      C.busy(up ? 760 : 450);
    }
    function lieDown(ms) {
      const A = POSE.sit, B = POSE.lie, lp = (a, b, e) => a + (b - a) * e, l0 = curLid;
      E.bookOpen.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px) scale(.8)' }], { duration: ms * .5, fill: 'forwards' });
      E.torso.animate([{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
      rustle();
      return C.tween(ms, e => {
        setBearAt({ bx: lp(A.bx, B.bx, e), by: lp(A.by, B.by, e), br: lp(A.br, B.br, e), qt: lp(A.qt, B.qt, e), qd: lp(A.qd, B.qd, e),
          pl: [lp(A.pl[0], B.pl[0], e), lp(A.pl[1], B.pl[1], e)], pr: [lp(A.pr[0], B.pr[0], e), lp(A.pr[1], B.pr[1], e)] });
        setLid(l0 + (1 - l0) * e);
      }, C.ease.inOut);
    }
    async function finale() {
      const g = C.gen(), r = run, G = S.goal, live = () => g === C.gen() && r === run;
      const say = () => { syncRow(); if (!wordsEl.hidden) { wordsEl.classList.remove('show'); void wordsEl.offsetWidth; wordsEl.classList.add('show'); } };
      C.busy(5300);
      if (tw) { tw.cancel(); tw = null; }
      svg.classList.remove('sleepy');
      for (let i = shownItems; i < ITEMS.length; i++) reveal(i, 0);
      if (S.rm) {
        setStars(G); setSky(1); setPose(true); setLid(1); syncRow();
        [E.zzz, E.dream].forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }));
        lullaby(); snore(3);
        C.showAgain(0);
        return;
      }
      lightStar(G);
      plink(G);
      // The whole string of stars twinkles once, end to end.
      E.stars.forEach((el, i) => { if (i < G - 1) el.querySelector('.on').animate([{ transform: 'none' }, { transform: 'scale(1.35)', offset: .5 }, { transform: 'none' }], { duration: 420, delay: 200 + i * Math.min(70, 900 / G), easing: 'ease-in-out' }); });
      const p0 = skyP;
      tw = C.tween(1300, e => setSky(p0 + (1 - p0) * e));
      await sleep(300); if (!live()) return;
      yawn(1150);
      await sleep(1100); if (!live()) return;
      // In tw, so Back or any redraw stops the lie-down where it is.
      tw = lieDown(850);
      await tw;
      if (!live()) return;
      tw = null;
      setPose(true);
      click();
      E.moonFace.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
      E.plushLie.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      E.bookShut.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      E.zzz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      E.dream.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 750, delay: 350, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
      lullaby(); snore(3.2);
      await sleep(600); if (!live()) return;
      hold = false;
      naming = true; say();
      await sleep(1500); if (!live()) return;
      naming = false; say();
      C.showAgain(500);
    }
    function wakeUp() {
      drawStatic();
      wakeSnd();
      if (S.rm) return;
      C.busy(800);
      hop();
      E.eyesOpen.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
      sparkle(E.head, 6);
    }

    return {
      layout,
      // (The bear's face is above the middle, so a long reward goes over the quilt.)
      rewardBox: (w, h) => ({ x: w * .05, y: h, w: w * .9, h: 0 }),
      render(o) {
        wordsEl.classList.remove('show');
        if (o.reason === 'again') { wakeUp(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        // The count stays up while the bear settles. The words come once it is asleep.
        if (o.dir > 0 && o.to === S.goal) { hold = !S.rm; syncRow(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); hop(); unplink(); C.busy(500); return; }
        stepTo(o.from, o.to);
      },
      bump(dir) {
        if (dir <= 0 || !lying) return;
        snore(0);
        if (S.rm) return;
        E.head.animate([{ transform: 'none' }, { transform: 'rotate(-6deg) translateY(1px)', offset: .4 }, { transform: 'rotate(-6deg) translateY(1px)', offset: .7 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
        E.zzz.animate([{ transform: 'none' }, { transform: 'scale(1.25)', offset: .4 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { items: shownItems, stars: litStars, lid: +curLid.toFixed(2), asleep: lying };
      }
    };
  }
});
