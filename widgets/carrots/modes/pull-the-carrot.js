/*
 * Pull the carrot, after the folk tale of the enormous turnip (Ріпка, Репка).
 *
 * Each tap brings one more helper to pull the giant carrot. The last helper is always the tiny mouse,
 * and the mouse makes it pop out. Everyone lands in a soft heap. Back sends the last helper home.
 */
Carrots.mode({
  key: 'pull-the-carrot',
  again: 'pullTheCarrot.plant',
  css: `
    /* ---- Pull the carrot ---- */
    :root {
      --sky-1: #a9dcff; --sky-2: #eaf7ff; --hill-1: #a6d97a; --hill-2: #86c65e; --grass: #63b546; --grass-2: #4e9c36;
      --soil-1: #8c5a33; --soil-2: #5f3a1f; --pebble: #a7774b; --dark-soil: #4a2c16; --tally: #f6dcb6; --tally-sh: rgba(40, 20, 5, .55);
      --cheer: #1f3b5a; --cheer-sh: rgba(255, 255, 255, .8); --name: #1f3b5a; --name-bg: rgba(255, 255, 255, .85);
    }
    :root[data-dark="1"] {
      --sky-1: #0c1631; --sky-2: #253a68; --hill-1: #2d5636; --hill-2: #23462b; --grass: #3a7337; --grass-2: #2c5c2a;
      --soil-1: #4b301c; --soil-2: #2a190c; --pebble: #5e3f28; --dark-soil: #1f1208; --tally: #e9c99c; --tally-sh: rgba(0, 0, 0, .7);
      --cheer: #fff4d6; --cheer-sh: rgba(0, 0, 0, .55); --name: #fff4d6; --name-bg: rgba(20, 28, 50, .8);
    }
    #win { background: linear-gradient(var(--sky-1), var(--sky-2)); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; }
    #tally, #cheer { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; overflow: hidden; pointer-events: none; }
    #cheer.wrap { white-space: normal; text-wrap: balance; }
    #tally { color: var(--tally); font-weight: 850; font-variant-numeric: tabular-nums; letter-spacing: .01em;
      text-shadow: 0 -.04em 0 var(--tally-sh), 0 .03em 0 rgba(255, 255, 255, .18); }
    #cheer { color: #ffd66b; font-weight: 850; line-height: 1.05; text-shadow: 0 -.04em 0 var(--tally-sh), 0 0 .35em rgba(255, 200, 80, .45); }
    #cheer[hidden], #tally[hidden] { display: none; }
    #cheer.pop { animation: cheerIn .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes cheerIn { from { transform: scale(.3) rotate(-6deg); opacity: 0; } to { transform: none; opacity: 1; } }
    #name { position: absolute; padding: .12em .5em; border-radius: 999px; background: var(--name-bg); color: var(--name); font-weight: 800; white-space: nowrap; pointer-events: none; transform: translate(-50%, -100%); opacity: 0; }
    #name.show { animation: nameIn 1.8s ease-out both; }
    @keyframes nameIn { 0% { opacity: 0; transform: translate(-50%, -60%) scale(.6); } 15% { opacity: 1; transform: translate(-50%, -100%) scale(1.05); } 25% { transform: translate(-50%, -100%) scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -130%); } }
    body.rm #name.show { animation: none; opacity: 1; }
    .star { transform-box: fill-box; transform-origin: center; animation: starUp 2.6s ease-out infinite; }
    @keyframes starUp { 0% { transform: translateY(8px) scale(.4); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-30px) scale(1); opacity: 0; } }
    #carrot .grow { transform-box: fill-box; transform-origin: 50% 30%; }
    .cloud { animation: drift 60s linear infinite; }
    @keyframes drift { from { transform: translateX(0); } to { transform: translateX(var(--drift, 80px)); } }
    .twinkle { animation: tw 3s ease-in-out infinite; }
    @keyframes tw { 50% { opacity: .3; } }
    body.rm .star, body.rm .cloud, body.rm .twinkle { animation: none; }
    body.rm .star { opacity: 1; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="tally"></div>
    <div id="cheer" hidden></div>
    <div id="name"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;

    // ---- The helpers. All face left, feet at (0, 0), in units where a grown-up is about 100 tall. ----
    const n1 = v => (Math.round(v * 10) / 10);
    function person(o, hand) {
      const k = o.k, K = v => n1(v * k), H = hand;
      let a = '';
      const dress = !!o.dress;
      // Legs and shoes. In a dress only the lower legs show.
      a += `<path d="M${K(4)},${K(-40)} Q${K(8)},${K(-20)} ${K(12)},${K(-3)}" stroke="${o.pantsD}" stroke-width="${K(9)}" fill="none" stroke-linecap="round"/>`;
      a += `<ellipse cx="${K(14)}" cy="${K(-2.5)}" rx="${K(7.5)}" ry="${K(4)}" fill="${o.shoeD || '#3a2a1e'}"/>`;
      a += `<path d="M${K(-3)},${K(-40)} Q${K(-8)},${K(-20)} ${K(-14)},${K(-3)}" stroke="${o.pants}" stroke-width="${K(9)}" fill="none" stroke-linecap="round"/>`;
      a += `<ellipse cx="${K(-16)}" cy="${K(-2.5)}" rx="${K(7.5)}" ry="${K(4)}" fill="${o.shoe || '#4a3526'}"/>`;
      if (o.braid) a += `<path d="M${K(10)},${K(-86)} Q${K(20)},${K(-78)} ${K(17)},${K(-64)}" stroke="${o.hair}" stroke-width="${K(5)}" fill="none" stroke-linecap="round"/><circle cx="${K(17)}" cy="${K(-63)}" r="${K(3.2)}" fill="${o.bow}"/>`;
      // Far arm.
      a += `<path d="M${K(3)},${K(-66)} L${n1(H[0] + 5 * k)},${n1(H[1] + 3 * k)}" stroke="${o.shirtD}" stroke-width="${K(7.5)}" stroke-linecap="round"/><circle cx="${n1(H[0] + 5 * k)}" cy="${n1(H[1] + 3 * k)}" r="${K(4.4)}" fill="${o.skinD}"/>`;
      // Body.
      if (dress) a += `<path d="M${K(-11)},${K(-75)} L${K(11)},${K(-75)} L${K(20)},${K(-26)} Q${K(0)},${K(-21)} ${K(-20)},${K(-26)} Z" fill="${o.shirt}"/>`;
      else a += `<rect x="${K(-13)}" y="${K(-75)}" width="${K(26)}" height="${K(39)}" rx="${K(6)}" fill="${o.shirt}"/>`;
      if (o.apron) a += `<path d="M${K(-12)},${K(-62)} L${K(-1)},${K(-62)} L${K(2)},${K(-28)} L${K(-19)},${K(-28)} Z" fill="#fffaf0" opacity=".95"/>`;
      if (o.belt) a += `<rect x="${K(-13)}" y="${K(-44)}" width="${K(26)}" height="${K(4)}" fill="${o.belt}"/>`;
      // Head.
      a += `<circle cx="${K(-1)}" cy="${K(-87)}" r="${K(12.5)}" fill="${o.skin}"/>`;
      a += `<circle cx="${K(-14)}" cy="${K(-85)}" r="${K(2.8)}" fill="${o.skinD}"/>`;
      a += `<circle cx="${K(-8)}" cy="${K(-89)}" r="${K(1.9)}" fill="#221b18"/>`;
      a += `<circle cx="${K(-5)}" cy="${K(-82)}" r="${K(2.6)}" fill="#ff8f8f" opacity=".45"/>`;
      if (!o.beard) a += `<path d="M${K(-12)},${K(-80)} q${K(3)},${K(2.4)} ${K(6)},${K(.2)}" stroke="#7a3b2a" stroke-width="${K(1.5)}" fill="none" stroke-linecap="round"/>`;
      if (o.beard) a += `<path d="M${K(-13)},${K(-83)} Q${K(-16)},${K(-68)} ${K(-4)},${K(-67)} Q${K(6)},${K(-69)} ${K(7)},${K(-82)} Q${K(-2)},${K(-78)} ${K(-13)},${K(-83)}Z" fill="#f4f4f2"/><path d="M${K(-16)},${K(-81)} q${K(4)},${K(-3)} ${K(8)},${K(0)}" stroke="#e8e8e6" stroke-width="${K(2.6)}" fill="none" stroke-linecap="round"/>`;
      if (o.hat === 'straw') a += `<path d="M${K(-10)},${K(-96)} Q${K(-10)},${K(-111)} ${K(1)},${K(-111)} Q${K(11)},${K(-111)} ${K(11)},${K(-96)} Z" fill="#ecc96c"/><rect x="${K(-10)}" y="${K(-100)}" width="${K(21)}" height="${K(3.4)}" fill="#c0573f"/><ellipse cx="${K(0)}" cy="${K(-96)}" rx="${K(19)}" ry="${K(4)}" fill="#e2bb57"/>`;
      if (o.hat === 'scarf') a += `<path d="M${K(-13)},${K(-88)} Q${K(-12)},${K(-102)} ${K(0)},${K(-101)} Q${K(13)},${K(-100)} ${K(13)},${K(-86)} L${K(12)},${K(-74)} L${K(5)},${K(-79)} Q${K(4)},${K(-88)} ${K(-4)},${K(-91)} Q${K(-9)},${K(-90)} ${K(-13)},${K(-88)}Z" fill="${o.scarf}"/>` +
        `<g fill="#fff" opacity=".85"><circle cx="${K(-4)}" cy="${K(-97)}" r="${K(1.4)}"/><circle cx="${K(5)}" cy="${K(-95)}" r="${K(1.4)}"/><circle cx="${K(9)}" cy="${K(-85)}" r="${K(1.4)}"/><circle cx="${K(-9)}" cy="${K(-93)}" r="${K(1.2)}"/></g>`;
      if (o.hat === 'cap') a += `<path d="M${K(-12)},${K(-91)} Q${K(-11)},${K(-101)} ${K(1)},${K(-101)} Q${K(13)},${K(-100)} ${K(12)},${K(-88)} Z" fill="${o.cap}"/><path d="M${K(-11)},${K(-91)} L${K(-25)},${K(-89)} Q${K(-19)},${K(-86)} ${K(-11)},${K(-87)}Z" fill="${o.cap}"/><path d="M${K(8)},${K(-88)} Q${K(13)},${K(-84)} ${K(11)},${K(-79)}" stroke="${o.hair}" stroke-width="${K(4)}" fill="none" stroke-linecap="round"/>`;
      if (o.hat === 'hair') a += `<path d="M${K(-12)},${K(-89)} Q${K(-11)},${K(-101)} ${K(1)},${K(-101)} Q${K(14)},${K(-100)} ${K(12)},${K(-84)} L${K(10)},${K(-78)} L${K(6)},${K(-86)} Q${K(-3)},${K(-93)} ${K(-12)},${K(-89)}Z" fill="${o.hair}"/>`;
      // Near arm, reaching for whoever is ahead.
      a += `<path d="M${K(-2)},${K(-66)} L${n1(H[0])},${n1(H[1])}" stroke="${o.shirt}" stroke-width="${K(8)}" stroke-linecap="round"/><circle cx="${n1(H[0])}" cy="${n1(H[1])}" r="${K(4.8)}" fill="${o.skin}"/>`;
      return a;
    }
    function beast(o, hand) {
      const k = o.k, K = v => n1(v * k), H = hand, bird = !!o.bird;
      let a = '';
      if (o.tail) a += o.tail(K);
      // Far leg and arm.
      a += `<path d="M${K(4)},${K(-20)} L${K(9)},${K(-3)}" stroke="${o.legD || o.bodyD}" stroke-width="${K(bird ? 3 : 8)}" stroke-linecap="round"/><ellipse cx="${K(10)}" cy="${K(-2)}" rx="${K(6)}" ry="${K(3.2)}" fill="${o.footD || o.bodyD}"/>`;
      a += `<path d="M${K(2)},${K(bird ? -32 : -46)} L${n1(H[0] + 5 * k)},${n1(H[1] + 3 * k)}" stroke="${o.armD || o.bodyD}" stroke-width="${K(bird ? 7 : 6.5)}" stroke-linecap="round"/>`;
      // Body.
      if (bird) a += `<ellipse cx="${K(3)}" cy="${K(-25)}" rx="${K(17)}" ry="${K(15)}" fill="${o.body}"/>`;
      else a += `<ellipse cx="${K(0)}" cy="${K(-34)}" rx="${K(15)}" ry="${K(21)}" fill="${o.body}"/><ellipse cx="${K(-5)}" cy="${K(-30)}" rx="${K(9)}" ry="${K(14)}" fill="${o.belly}"/>`;
      if (o.spines) a += o.spines(K);
      if (o.stripes) a += o.stripes(K);
      a += `<path d="M${K(-3)},${K(-18)} L${K(-10)},${K(-3)}" stroke="${o.leg || o.body}" stroke-width="${K(bird ? 3 : 8)}" stroke-linecap="round"/><ellipse cx="${K(-12)}" cy="${K(-2)}" rx="${K(6.5)}" ry="${K(3.4)}" fill="${o.foot || o.bodyD}"/>`;
      // Neck and head.
      if (o.neck) a += `<path d="M${K(-4)},${K(-34)} Q${K(-9)},${K(-48)} ${K(-7)},${K(o.neck)}" stroke="${o.body}" stroke-width="${K(9)}" fill="none" stroke-linecap="round"/>`;
      const hy = o.headY ?? -62, hr = o.headR ?? 13;
      if (o.earsBack) a += o.earsBack(K);
      a += o.headShape ? o.headShape(K) : `<circle cx="${K(-4)}" cy="${K(hy)}" r="${K(hr)}" fill="${o.head || o.body}"/>`;
      if (o.ears) a += o.ears(K);
      if (o.face) a += o.face(K);
      else a += `<circle cx="${K(-10)}" cy="${K(hy - 3)}" r="${K(2.1)}" fill="#1d1712"/><circle cx="${K(-9.4)}" cy="${K(hy - 3.6)}" r="${K(.7)}" fill="#fff"/>`;
      // Near arm.
      a += `<path d="M${K(-2)},${K(bird ? -32 : -46)} L${n1(H[0])},${n1(H[1])}" stroke="${o.arm || o.body}" stroke-width="${K(bird ? 8 : 7)}" stroke-linecap="round"/><circle cx="${n1(H[0])}" cy="${n1(H[1])}" r="${K(bird ? 4 : 4.4)}" fill="${o.paw || o.bodyD}"/>`;
      return a;
    }
    const HELP = {
      grandpa: { size: 110, type: 'p', o: { k: 1, skin: '#f2c9a0', skinD: '#e0a77c', shirt: '#4a7fd6', shirtD: '#3462ad', pants: '#7a5631', pantsD: '#5e4224', hat: 'straw', beard: true, belt: '#3b2a1a' } },
      grandma: { size: 101, type: 'p', o: { k: .96, skin: '#f4cfa8', skinD: '#e2ab80', shirt: '#9461d6', shirtD: '#7448b3', pants: '#e2ab80', pantsD: '#cf9a70', hat: 'scarf', scarf: '#e5473d', dress: true, apron: true, shoe: '#6a3d2a' } },
      bear: { size: 108, type: 'b', o: { k: 1.38, body: '#8b5a2b', bodyD: '#6c431f', belly: '#c99c6c', paw: '#5a3719',
        ears: K => `<circle cx="${K(-12)}" cy="${K(-73)}" r="${K(5)}" fill="#8b5a2b"/><circle cx="${K(-12)}" cy="${K(-73)}" r="${K(2.6)}" fill="#c99c6c"/><circle cx="${K(4)}" cy="${K(-75)}" r="${K(5)}" fill="#8b5a2b"/><circle cx="${K(4)}" cy="${K(-75)}" r="${K(2.6)}" fill="#c99c6c"/>`,
        face: K => `<ellipse cx="${K(-15)}" cy="${K(-58)}" rx="${K(7)}" ry="${K(5.4)}" fill="#c99c6c"/><circle cx="${K(-21)}" cy="${K(-60)}" r="${K(2.6)}" fill="#2a1a10"/><circle cx="${K(-10)}" cy="${K(-66)}" r="${K(2.1)}" fill="#1d1712"/>`,
        tail: K => `<circle cx="${K(14)}" cy="${K(-24)}" r="${K(4.5)}" fill="#6c431f"/>` } },
      boy: { size: 88, type: 'p', o: { k: .8, skin: '#c98e62', skinD: '#ad7247', shirt: '#ffb11f', shirtD: '#e0920a', pants: '#3e62b8', pantsD: '#2f4b8f', hat: 'cap', cap: '#2e9f5b', hair: '#2b1d14', shoe: '#e8e8e8', shoeD: '#c9c9c9' } },
      girl: { size: 79, type: 'p', o: { k: .76, skin: '#8d5a3b', skinD: '#74462b', shirt: '#ff6f95', shirtD: '#e04d76', pants: '#74462b', pantsD: '#5f3822', hat: 'hair', hair: '#2a1a12', braid: true, bow: '#ffd23f', dress: true, shoe: '#c0392b' } },
      goat: { size: 70, type: 'b', o: { k: .92, body: '#f1eee8', bodyD: '#cdc7bc', belly: '#ffffff', paw: '#6d6457', foot: '#6d6457', footD: '#5a5246',
        earsBack: K => `<path d="M${K(-2)},${K(-72)} Q${K(6)},${K(-86)} ${K(14)},${K(-80)}" stroke="#b9a582" stroke-width="${K(4)}" fill="none" stroke-linecap="round"/>`,
        ears: K => `<ellipse cx="${K(6)}" cy="${K(-64)}" rx="${K(7.5)}" ry="${K(3)}" fill="#ddd5c8" transform="rotate(24 ${K(6)} ${K(-64)})"/>`,
        face: K => `<ellipse cx="${K(-15)}" cy="${K(-58)}" rx="${K(6.5)}" ry="${K(5.4)}" fill="#e6dfd3"/><circle cx="${K(-19)}" cy="${K(-59)}" r="${K(1.3)}" fill="#6d6457"/><path d="M${K(-14)},${K(-53)} L${K(-11)},${K(-44)} L${K(-8)},${K(-53)}Z" fill="#ddd5c8"/><circle cx="${K(-10)}" cy="${K(-66)}" r="${K(2.1)}" fill="#1d1712"/>`,
        tail: K => `<path d="M${K(12)},${K(-44)} q${K(6)},${K(-6)} ${K(5)},${K(-11)}" stroke="#e5e0d6" stroke-width="${K(4)}" fill="none" stroke-linecap="round"/>` } },
      pig: { size: 58, type: 'b', o: { k: .76, body: '#f7a8bb', bodyD: '#e98aa2', belly: '#ffc4d2', paw: '#d9708b',
        ears: K => `<path d="M${K(-8)},${K(-73)} L${K(2)},${K(-81)} L${K(3)},${K(-70)}Z" fill="#e98aa2"/>`,
        face: K => `<ellipse cx="${K(-18)}" cy="${K(-60)}" rx="${K(4.4)}" ry="${K(5.6)}" fill="#f08aa3"/><circle cx="${K(-19)}" cy="${K(-62)}" r="${K(1)}" fill="#a84b63"/><circle cx="${K(-19)}" cy="${K(-58)}" r="${K(1)}" fill="#a84b63"/><circle cx="${K(-9)}" cy="${K(-66)}" r="${K(2)}" fill="#1d1712"/>`,
        tail: K => `<path d="M${K(13)},${K(-30)} c${K(7)},${K(-1)} ${K(8)},${K(-8)} ${K(3)},${K(-8)} c${K(-4)},${K(0)} ${K(-3)},${K(6)} ${K(4)},${K(5)}" stroke="#e98aa2" stroke-width="${K(2.4)}" fill="none" stroke-linecap="round"/>` } },
      dog: { size: 56, type: 'b', o: { k: .74, body: '#d39a5a', bodyD: '#a8733c', belly: '#f2d3a8', paw: '#8a5a2b',
        ears: K => `<ellipse cx="${K(3)}" cy="${K(-62)}" rx="${K(5.4)}" ry="${K(11)}" fill="#8a5a2b" transform="rotate(14 ${K(3)} ${K(-62)})"/>`,
        face: K => `<ellipse cx="${K(-17)}" cy="${K(-58)}" rx="${K(7.5)}" ry="${K(5.4)}" fill="#f2d3a8"/><circle cx="${K(-23)}" cy="${K(-60)}" r="${K(2.6)}" fill="#1d1712"/><circle cx="${K(-10)}" cy="${K(-66)}" r="${K(2.1)}" fill="#1d1712"/><path d="M${K(-12)},${K(-50)} Q${K(-2)},${K(-46)} ${K(8)},${K(-51)}" stroke="#e5473d" stroke-width="${K(3.4)}" fill="none"/>`,
        tail: K => `<path d="M${K(13)},${K(-32)} Q${K(22)},${K(-36)} ${K(24)},${K(-50)}" stroke="#d39a5a" stroke-width="${K(5)}" fill="none" stroke-linecap="round"/>` } },
      goose: { size: 66, type: 'b', o: { k: .82, bird: true, body: '#fbfbfb', bodyD: '#d9d9d9', arm: '#efefef', armD: '#d0d0d0', paw: '#e3e3e3', leg: '#ff9f1a', legD: '#e88a0a', foot: '#ff9f1a', footD: '#e88a0a', neck: -60, headY: -66, headR: 8,
        face: K => `<path d="M${K(-14)},${K(-68)} L${K(-27)},${K(-65)} L${K(-14)},${K(-62)}Z" fill="#ff9f1a"/><circle cx="${K(-9)}" cy="${K(-68)}" r="${K(1.7)}" fill="#1d1712"/>`,
        tail: K => `<path d="M${K(16)},${K(-28)} L${K(26)},${K(-36)} L${K(20)},${K(-22)}Z" fill="#e3e3e3"/>` } },
      cat: { size: 50, type: 'b', o: { k: .64, body: '#8f939e', bodyD: '#6b6f79', belly: '#dcdee3', paw: '#6b6f79',
        ears: K => `<path d="M${K(-13)},${K(-71)} L${K(-10)},${K(-83)} L${K(-4)},${K(-74)}Z" fill="#8f939e"/><path d="M${K(-11)},${K(-73)} L${K(-9.6)},${K(-79)} L${K(-6.4)},${K(-74.5)}Z" fill="#f4a7b9"/><path d="M${K(0)},${K(-74)} L${K(5)},${K(-84)} L${K(8)},${K(-71)}Z" fill="#7d818c"/>`,
        face: K => `<ellipse cx="${K(-15)}" cy="${K(-59)}" rx="${K(5)}" ry="${K(4)}" fill="#dcdee3"/><path d="M${K(-19)},${K(-62)} l${K(2)},${K(2)} l${K(2)},${K(-2)}Z" fill="#f08aa3"/><path d="M${K(-17)},${K(-59)} l${K(-9)},${K(-2)} M${K(-17)},${K(-58)} l${K(-9)},${K(2)}" stroke="#4a4d55" stroke-width="${K(.8)}"/><path d="M${K(-12)},${K(-66)} q${K(2)},${K(-2)} ${K(4)},${K(0)}" stroke="#1d1712" stroke-width="${K(1.8)}" fill="none" stroke-linecap="round"/>`,
        stripes: K => `<path d="M${K(8)},${K(-48)} q${K(5)},${K(4)} ${K(6)},${K(10)} M${K(10)},${K(-36)} q${K(4)},${K(4)} ${K(4)},${K(9)}" stroke="#6b6f79" stroke-width="${K(2.6)}" fill="none" stroke-linecap="round"/>`,
        tail: K => `<path d="M${K(13)},${K(-26)} Q${K(30)},${K(-30)} ${K(24)},${K(-56)}" stroke="#8f939e" stroke-width="${K(5)}" fill="none" stroke-linecap="round"/>` } },
      rabbit: { size: 56, type: 'b', o: { k: .6, body: '#ebe7e1', bodyD: '#cfc8bf', belly: '#ffffff', paw: '#cfc8bf',
        earsBack: K => `<ellipse cx="${K(4)}" cy="${K(-86)}" rx="${K(4.4)}" ry="${K(15)}" fill="#d9d2c8" transform="rotate(14 ${K(4)} ${K(-86)})"/>`,
        ears: K => `<ellipse cx="${K(-6)}" cy="${K(-87)}" rx="${K(4.4)}" ry="${K(15)}" fill="#ebe7e1" transform="rotate(-8 ${K(-6)} ${K(-87)})"/><ellipse cx="${K(-6)}" cy="${K(-87)}" rx="${K(2.2)}" ry="${K(11)}" fill="#f6b8c6" transform="rotate(-8 ${K(-6)} ${K(-87)})"/>`,
        face: K => `<circle cx="${K(-16)}" cy="${K(-59)}" r="${K(4.4)}" fill="#ffffff"/><circle cx="${K(-19)}" cy="${K(-61)}" r="${K(1.8)}" fill="#f08aa3"/><rect x="${K(-17)}" y="${K(-56)}" width="${K(2.6)}" height="${K(3)}" fill="#fff" stroke="#cfc8bf" stroke-width="${K(.5)}"/><circle cx="${K(-10)}" cy="${K(-65)}" r="${K(2.1)}" fill="#1d1712"/>`,
        tail: K => `<circle cx="${K(15)}" cy="${K(-22)}" r="${K(6)}" fill="#ffffff"/>` } },
      duck: { size: 42, type: 'b', o: { k: .58, bird: true, body: '#c3ad8f', bodyD: '#a08b6e', arm: '#b39d80', armD: '#94805f', paw: '#94805f', head: '#2f8f5b', leg: '#ff9f1a', legD: '#e88a0a', foot: '#ff9f1a', footD: '#e88a0a', neck: -50, headY: -54, headR: 9,
        face: K => `<path d="M${K(-12)},${K(-55)} Q${K(-24)},${K(-56)} ${K(-24)},${K(-51)} Q${K(-18)},${K(-49)} ${K(-12)},${K(-51)}Z" fill="#ffd23f"/><circle cx="${K(-8)}" cy="${K(-57)}" r="${K(1.7)}" fill="#1d1712"/><path d="M${K(-12)},${K(-46)} Q${K(-4)},${K(-43)} ${K(4)},${K(-46)}" stroke="#fff" stroke-width="${K(2)}" fill="none"/>`,
        tail: K => `<path d="M${K(17)},${K(-26)} L${K(25)},${K(-32)} L${K(21)},${K(-20)}Z" fill="#a08b6e"/>` } },
      frog: { size: 34, type: 'b', o: { k: .5, body: '#5cbf5c', bodyD: '#3f9a44', belly: '#cdf0aa', paw: '#3f9a44', headY: -58, headR: 14,
        headShape: K => `<ellipse cx="${K(-5)}" cy="${K(-58)}" rx="${K(15)}" ry="${K(11)}" fill="#5cbf5c"/>`,
        ears: K => `<circle cx="${K(-12)}" cy="${K(-68)}" r="${K(5.4)}" fill="#5cbf5c"/><circle cx="${K(-12)}" cy="${K(-69)}" r="${K(3.6)}" fill="#fff"/><circle cx="${K(-13.4)}" cy="${K(-69)}" r="${K(2)}" fill="#1d1712"/>`,
        face: K => `<path d="M${K(-20)},${K(-55)} Q${K(-10)},${K(-50)} ${K(2)},${K(-54)}" stroke="#2c7a33" stroke-width="${K(1.8)}" fill="none" stroke-linecap="round"/>` } },
      hedgehog: { size: 34, type: 'b', o: { k: .5, body: '#e8cfa8', bodyD: '#c9ad85', belly: '#f4e3c6', paw: '#8a6a45',
        spines: K => { let p = `M${K(-2)},${K(-74)}`; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i * Math.PI / 8.5, a2 = a + Math.PI / 17; p += ` L${K(4 + Math.cos(a2) * 24)},${K(-40 + Math.sin(a2) * 34)} L${K(4 + Math.cos(a + Math.PI / 8.5) * 15)},${K(-40 + Math.sin(a + Math.PI / 8.5) * 24)}`; } return `<path d="${p} L${K(-2)},${K(-20)}Z" fill="#6a4426"/>`; },
        face: K => `<path d="M${K(-12)},${K(-66)} L${K(-27)},${K(-60)} L${K(-12)},${K(-55)}Z" fill="#e8cfa8"/><circle cx="${K(-27)}" cy="${K(-60)}" r="${K(2.2)}" fill="#1d1712"/><circle cx="${K(-10)}" cy="${K(-64)}" r="${K(2.1)}" fill="#1d1712"/>` } },
      mouse: { size: 24, type: 'b', o: { k: .34, body: '#9ba2ab', bodyD: '#7e858e', belly: '#e1e4e8', paw: '#f2a7b5',
        earsBack: K => `<circle cx="${K(6)}" cy="${K(-77)}" r="${K(8)}" fill="#8b929b"/><circle cx="${K(6)}" cy="${K(-77)}" r="${K(5)}" fill="#f6b8c6"/>`,
        ears: K => `<circle cx="${K(-6)}" cy="${K(-77)}" r="${K(8)}" fill="#9ba2ab"/><circle cx="${K(-6)}" cy="${K(-77)}" r="${K(5)}" fill="#f6b8c6"/>`,
        face: K => `<path d="M${K(-12)},${K(-66)} L${K(-25)},${K(-60)} L${K(-12)},${K(-55)}Z" fill="#9ba2ab"/><circle cx="${K(-25)}" cy="${K(-60)}" r="${K(2.2)}" fill="#f08aa3"/><path d="M${K(-21)},${K(-60)} l${K(-8)},${K(-3)} M${K(-21)},${K(-59)} l${K(-8)},${K(2)}" stroke="#4a4d55" stroke-width="${K(.9)}"/><circle cx="${K(-10)}" cy="${K(-65)}" r="${K(2.4)}" fill="#1d1712"/><circle cx="${K(-9.3)}" cy="${K(-65.8)}" r="${K(.8)}" fill="#fff"/>`,
        tail: K => `<path d="M${K(13)},${K(-22)} C${K(34)},${K(-30)} ${K(40)},${K(-4)} ${K(56)},${K(-10)}" stroke="#d7a9b1" stroke-width="${K(2.6)}" fill="none" stroke-linecap="round"/>` } }
    };
    // Anchors in units: where the arm starts, where the next helper holds on, how far the hands reach ahead.
    function anchors(id) {
      const d = HELP[id], k = d.o.k;
      if (d.type === 'p') return { sh: [-2 * k, -66 * k], back: [12 * k, -50 * k], reach: 30 * k };
      if (d.o.bird) return { sh: [-2 * k, -32 * k], back: [17 * k, -24 * k], reach: 22 * k };
      return { sh: [-2 * k, -46 * k], back: [14 * k, -32 * k], reach: 25 * k };
    }
    const ORDER = ['grandpa', 'grandma', 'bear', 'boy', 'girl', 'goat', 'pig', 'dog', 'goose', 'cat', 'rabbit', 'duck', 'frog', 'hedgehog', 'mouse'];
    const CORE = ['grandpa', 'grandma', 'girl', 'dog', 'cat'];
    const EXTRA = ['boy', 'goat', 'pig', 'goose', 'rabbit', 'hedgehog', 'duck', 'bear', 'frog'];
    function cast(goal) {
      const n = goal - 1, chosen = new Set(CORE.slice(0, Math.min(n, 5)));
      EXTRA.slice(0, Math.max(0, n - 5)).forEach(x => chosen.add(x));
      return ORDER.filter(x => chosen.has(x) && x !== 'mouse').concat(['mouse']);
    }

    // ---- Scene ----
    const svg = document.getElementById('scene'), tally = document.getElementById('tally'), cheer = document.getElementById('cheer'), nameTag = document.getElementById('name');
    let G = {}, helperEls = [], carrotEl = null, heapOn = false;
    const LEAN = 9;
    function rot([x, y], deg) { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }
    // Work out the whole line for this goal in units, then fit it to the window.
    function plan() {
      const ids = cast(S.goal), pos = [];
      let target = [22, -60]; // the carrot leaves, in units from the carrot's middle at the ground
      ids.forEach((id, i) => {
        const a = anchors(id), lean = id === 'mouse' ? 4 : LEAN;
        const feet = [target[0] + a.reach + (i ? 2 : 4), 0];
        const back = rot(a.back, lean);
        pos.push({ id, feet, lean, target: target.slice() });
        target = [feet[0] + back[0], back[1]];
        if (id === 'cat') target = [feet[0] + rot([27 * HELP.cat.o.k, -40 * HELP.cat.o.k], lean)[0], rot([27 * HELP.cat.o.k, -40 * HELP.cat.o.k], lean)[1]];
      });
      const span = pos[pos.length - 1].feet[0] + 30 + 40; // carrot half width on the left
      return { ids, pos, span };
    }
    function layout(w, hh) {
      G = { w, h: hh };
      const btn = parseFloat(getComputedStyle(document.getElementById('win')).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(document.getElementById('win')).getPropertyValue('--btn-gap')) || 8;
      G.btn = btn; G.gap = gap;
      G.ground = Math.round(hh * .58);
      const P = plan();
      const padL = Math.max(8, w * .03), padR = Math.max(8, w * .03);
      G.s = Math.min((w - padL - padR) / P.span, (G.ground - Math.max(10, hh * .06)) / 128, 4.5);
      G.cx = padL + 40 * G.s;
      G.plan = P;
      draw();
    }

    // ---- Drawing ----
    function carrotSvg(s) {
      // The carrot, in px around its middle at the ground. Leaves up, root down.
      const W = 70 * s, L = 210 * s, top = -10 * s;
      const r = C.rng(5);
      let ridges = '';
      for (let i = 1; i < 9; i++) { const y = top + L * i / 10, half = (W / 2) * (1 - i / 10) * .9, side = i % 2 ? -1 : 1; ridges += `<path d="M${n1(side * half * .9)},${n1(y)} q${n1(-side * half * .5)},${n1(3 * s)} ${n1(-side * half * .9)},${n1(1 * s)}" stroke="#d9611a" stroke-width="${n1(Math.max(1.2, 2.4 * s))}" fill="none" stroke-linecap="round" opacity=".8"/>`; }
      let leaves = '';
      const fr = [[-24, -112, -14], [-8, -128, -4], [8, -124, 6], [22, -108, 16], [34, -86, 22]];
      fr.forEach(([dx, dy, lean], i) => {
        const x2 = dx * s, y2 = dy * s, c = i % 2 ? '#3fae4a' : '#58c35a';
        leaves += `<path d="M${n1(-4 * s + i * 2 * s)},${n1(top)} Q${n1((dx * .3 - 6) * s)},${n1(dy * .5 * s)} ${n1(x2)},${n1(y2)}" stroke="#2f8f3a" stroke-width="${n1(Math.max(1.5, 4 * s))}" fill="none" stroke-linecap="round"/>`;
        for (let j = 1; j <= 4; j++) {
          const k = j / 4.6, px = (-4 * s + i * 2 * s) * (1 - k) + x2 * k + (dx * .3 - 6) * s * 2 * k * (1 - k), py = top * (1 - k) + y2 * k + (dy * .5 * s - top) * 2 * k * (1 - k);
          leaves += `<ellipse cx="${n1(px - 8 * s)}" cy="${n1(py)}" rx="${n1(11 * s)}" ry="${n1(5 * s)}" fill="${c}" transform="rotate(${-30 + lean} ${n1(px - 8 * s)} ${n1(py)})"/><ellipse cx="${n1(px + 8 * s)}" cy="${n1(py - 2 * s)}" rx="${n1(11 * s)}" ry="${n1(5 * s)}" fill="${c}" transform="rotate(${30 + lean} ${n1(px + 8 * s)} ${n1(py - 2 * s)})"/>`;
        }
        leaves += `<ellipse cx="${n1(x2)}" cy="${n1(y2 - 4 * s)}" rx="${n1(7 * s)}" ry="${n1(12 * s)}" fill="${c}" transform="rotate(${lean} ${n1(x2)} ${n1(y2)})"/>`;
      });
      const body = `<path d="M${n1(-W / 2)},${n1(top + 8 * s)} Q${n1(-W / 2)},${n1(top - 4 * s)} 0,${n1(top - 4 * s)} Q${n1(W / 2)},${n1(top - 4 * s)} ${n1(W / 2)},${n1(top + 8 * s)} C${n1(W * .42)},${n1(top + L * .5)} ${n1(W * .12)},${n1(top + L * .9)} 0,${n1(top + L)} C${n1(-W * .12)},${n1(top + L * .9)} ${n1(-W * .42)},${n1(top + L * .5)} ${n1(-W / 2)},${n1(top + 8 * s)}Z" fill="url(#carrotG)"/>`;
      return `<g class="leaves">${leaves}</g>${body}${ridges}<ellipse cx="${n1(-W * .18)}" cy="${n1(top + L * .18)}" rx="${n1(W * .08)}" ry="${n1(L * .16)}" fill="#fff" opacity=".22"/>`;
    }
    function bgSvg() {
      const W = G.w, H = G.h, g = G.ground, dark = C.dark(), r = C.rng(9);
      let o = `<defs><linearGradient id="soilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--soil-1)"/><stop offset="1" style="stop-color:var(--soil-2)"/></linearGradient>
        <linearGradient id="carrotG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7892b"/><stop offset=".55" stop-color="#ff9a3c"/><stop offset="1" stop-color="#e86f1c"/></linearGradient>
        <radialGradient id="glowM"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
      if (dark) {
        for (let i = 0; i < 50; i++) o += `<circle class="twinkle" style="animation-delay:${(-r() * 3).toFixed(2)}s" cx="${n1(r() * W)}" cy="${n1(r() * g * .7)}" r="${n1(.6 + r() * 1.2)}" fill="#fff" opacity="${(.4 + r() * .6).toFixed(2)}"/>`;
        o += `<circle cx="${n1(W * .86)}" cy="${n1(g * .22)}" r="${n1(Math.min(W, H) * .05)}" fill="#f6f1cf"/><circle cx="${n1(W * .86 - Math.min(W, H) * .015)}" cy="${n1(g * .22 - Math.min(W, H) * .01)}" r="${n1(Math.min(W, H) * .012)}" fill="#e2dcb5"/>`;
      } else {
        o += `<circle cx="${n1(W * .86)}" cy="${n1(g * .22)}" r="${n1(Math.min(W, H) * .1)}" fill="#fff6c4" opacity=".6"/><circle cx="${n1(W * .86)}" cy="${n1(g * .22)}" r="${n1(Math.min(W, H) * .06)}" fill="#ffd75e"/>`;
        for (let i = 0; i < 3; i++) {
          const cx = W * (.12 + i * .3 + r() * .08), cy = g * (.16 + r() * .2), cs = Math.min(W, H) * (.05 + r() * .03);
          o += `<g class="cloud" style="--drift:${n1(W * .08)}px;animation-delay:${(-r() * 60).toFixed(1)}s" fill="#fff" opacity=".9"><ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(cs * 1.6)}" ry="${n1(cs * .7)}"/><circle cx="${n1(cx - cs * .5)}" cy="${n1(cy - cs * .3)}" r="${n1(cs * .7)}"/><circle cx="${n1(cx + cs * .4)}" cy="${n1(cy - cs * .45)}" r="${n1(cs * .85)}"/></g>`;
        }
      }
      o += `<path d="M0,${n1(g)} L0,${n1(g - H * .12)} Q${n1(W * .2)},${n1(g - H * .2)} ${n1(W * .45)},${n1(g - H * .1)} T${n1(W)},${n1(g - H * .14)} L${n1(W)},${n1(g)}Z" fill="var(--hill-1)"/>`;
      o += `<path d="M0,${n1(g)} L0,${n1(g - H * .05)} Q${n1(W * .35)},${n1(g - H * .11)} ${n1(W * .7)},${n1(g - H * .05)} T${n1(W)},${n1(g - H * .06)} L${n1(W)},${n1(g)}Z" fill="var(--hill-2)"/>`;
      o += `<rect x="0" y="${g}" width="${W}" height="${H - g}" fill="url(#soilG)"/>`;
      for (let i = 0; i < 70; i++) o += `<ellipse cx="${n1(r() * W)}" cy="${n1(g + 8 + r() * (H - g))}" rx="${n1(1.5 + r() * 4)}" ry="${n1(1 + r() * 2.4)}" fill="var(--pebble)" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
      return o;
    }
    function grassSvg() {
      const W = G.w, g = G.ground, gh = Math.max(5, G.h * .022), r = C.rng(3);
      let o = `<rect x="0" y="${n1(g - gh * .4)}" width="${W}" height="${n1(gh)}" fill="var(--grass)"/>`;
      let d = '';
      for (let x = 0; x < W; x += Math.max(3, gh * .55)) d += `M${n1(x)},${n1(g + gh * .3)} l${n1(gh * .25)},${n1(-gh * (.8 + r() * .7))} l${n1(gh * .25)},${n1(gh * (.8 + r() * .5))}`;
      return o + `<path d="${d}" fill="var(--grass-2)"/>`;
    }
    function helperSvg(p) {
      const d = HELP[p.id], a = anchors(p.id), s = G.s;
      // The hand target, from the screen back into this helper's own units.
      const tg = [(p.target[0] - p.feet[0]), p.target[1]];
      const hand = rot(tg, -p.lean);
      return d.type === 'p' ? person(d.o, hand) : beast(d.o, hand);
    }
    function place(el, st) {
      el.setAttribute('transform', `translate(${n1(st.x)} ${n1(st.y)}) rotate(${n1(st.r)}) scale(${(st.s * (st.flip || 1)).toFixed(4)} ${st.s.toFixed(4)})`);
      el.style.opacity = st.a == null ? '' : st.a;
    }
    function restState(i) { const p = G.plan.pos[i]; return { x: G.cx + p.feet[0] * G.s, y: G.ground, r: p.lean, s: G.s, flip: 1, a: 1 }; }
    // The heap: the carrot lies on the grass, everyone lands on their backs on top of it, and the mouse stands on top.
    function carrotHeap() { const s = G.s; return { x: G.cx + 34 * s, y: G.ground - 35 * s, r: -90 }; }
    const carrotTopAt = f => { const c = carrotHeap(), s = G.s; return [c.x - 10 * s + f * 210 * s, c.y - 35 * s * Math.pow(Math.max(0, 1 - f), .85)]; };
    function heapState(i) {
      const p = G.plan.pos[i], n = G.plan.pos.length - 1, s = G.s, id = p.id, k = HELP[id].o.k, size = HELP[id].size;
      if (id === 'mouse') { const [x, y] = carrotTopAt(.4); return { x, y: y - 34 * s, r: 0, s, flip: -1, a: 1 }; }
      const r = C.rng(i * 13 + 5), f = .06 + .74 * (i + .5) / Math.max(1, n), [cxp, cyp] = carrotTopAt(f);
      const flip = i % 3 === 2 ? -1 : 1, depth = (HELP[id].type === 'p' ? 13 : 15) * k * s;
      return { x: cxp - flip * size * s * .42, y: cyp - depth - (i % 2) * 8 * s, r: flip * (82 + r() * 16), s, flip, a: 1 };
    }
    // The mouse cheers with its arms up on top of the heap.
    function mouseArt(cheer) {
      const i = G.plan.pos.length - 1, el = helperEls[i];
      if (!el || el.dataset.cheer === String(cheer)) return;
      el.dataset.cheer = String(cheer);
      const k = HELP.mouse.o.k;
      el.innerHTML = cheer ? beast(HELP.mouse.o, [-10 * k, -88 * k]) : helperSvg(G.plan.pos[i]);
    }
    function spotlight(on) {
      const old = svg.querySelector('#spot');
      if (old) old.remove();
      if (!on) return;
      const st = heapState(G.plan.pos.length - 1), R = Math.max(14, 30 * G.s);
      const c = svgEl('circle', { id: 'spot', cx: n1(st.x), cy: n1(st.y - 10 * G.s), r: n1(R), fill: 'url(#glowM)', opacity: '.85' });
      svg.querySelector('#helpers').insertBefore(c, svg.querySelector('#helpers').firstChild);
    }
    function carrotRest() { const pr = S.count / S.goal, s = G.s; return { x: G.cx, y: G.ground - pr * 16 * s, r: 0 }; }
    function placeCarrot(st) { carrotEl.setAttribute('transform', `translate(${n1(st.x)} ${n1(st.y)}) rotate(${n1(st.r)})`); }

    function draw() {
      const W = G.w, H = G.h, s = G.s;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      heapOn = S.count === S.goal;
      let o = bgSvg();
      // A dark patch of loose soil where the carrot sits, and the hole when it's out.
      o += `<g id="hole"><ellipse cx="${n1(G.cx)}" cy="${n1(G.ground + 90 * s)}" rx="${n1(44 * s)}" ry="${n1(112 * s)}" fill="var(--dark-soil)" opacity=".55"/></g>`;
      o += `<g id="cracks"></g>`;
      o += grassSvg();
      o += `<g id="carrot"><g class="grow">${carrotSvg(s)}</g></g>`;
      o += `<g id="helpers"></g><g id="fx"></g>`;
      svg.innerHTML = o;
      carrotEl = svg.querySelector('#carrot');
      const hg = svg.querySelector('#helpers');
      helperEls = G.plan.pos.map((p, i) => {
        const g = svgEl('g', { class: 'hp', 'data-id': p.id }, helperSvg(p));
        hg.appendChild(g);
        return g;
      });
      syncStatic();
      drawText();
      if (heapOn) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    function cracks() {
      const el = svg.querySelector('#cracks'), s = G.s, n = Math.floor(S.count / S.goal * 6), r = C.rng(21);
      let o = '';
      for (let i = 0; i < n && !heapOn; i++) {
        const side = i % 2 ? 1 : -1, x0 = G.cx + side * (36 + i * 3) * s, y0 = G.ground + 2;
        o += `<path d="M${n1(x0)},${n1(y0)} l${n1(side * (8 + r() * 10) * s)},${n1((6 + r() * 8) * s)} l${n1(side * (2 + r() * 8) * s)},${n1((8 + r() * 8) * s)}" stroke="var(--dark-soil)" stroke-width="${n1(Math.max(1.5, 3 * s))}" fill="none" stroke-linecap="round"/>`;
      }
      el.innerHTML = o;
    }
    function syncStatic() {
      heapOn = S.count === S.goal;
      helperEls.forEach((g, i) => {
        if (i >= S.count) { g.style.display = 'none'; return; }
        g.style.display = '';
        place(g, heapOn ? heapState(i) : restState(i));
      });
      mouseArt(heapOn);
      if (heapOn) place(helperEls[helperEls.length - 1], heapState(helperEls.length - 1));
      placeCarrot(heapOn ? carrotHeap() : carrotRest());
      svg.querySelector('#hole').style.opacity = heapOn ? '1' : '.6';
      cracks();
      stars(heapOn);
      spotlight(heapOn);
      nameTag.classList.remove('show');
      if (S.rm && S.count && !heapOn) showName(S.count - 1);
    }
    function stars(on) {
      const fx = svg.querySelector('#fx');
      fx.innerHTML = '';
      if (!on) return;
      const s = G.s, r = C.rng(77);
      const [x0, y0] = carrotTopAt(.02), [x1] = carrotTopAt(.9);
      let o = '';
      for (let i = 0; i < 9; i++) {
        const R = Math.max(4, 7 * s), x = x0 + (x1 - x0) * (i + .5) / 9, y = Math.max(R * 2.5 + 4, y0 - (55 + r() * 60) * s);
        const heart = i % 3 === 1;
        o += heart ? `<path class="star" style="animation-delay:${(i * .29).toFixed(2)}s" d="M${n1(x)},${n1(y + R)} C${n1(x - R * 1.6)},${n1(y - R * .2)} ${n1(x - R * .6)},${n1(y - R * 1.4)} ${n1(x)},${n1(y - R * .4)} C${n1(x + R * .6)},${n1(y - R * 1.4)} ${n1(x + R * 1.6)},${n1(y - R * .2)} ${n1(x)},${n1(y + R)}Z" fill="#ff6f91"/>`
          : `<path class="star" style="animation-delay:${(i * .29).toFixed(2)}s" d="M${n1(x)},${n1(y - R)} L${n1(x + R * .3)},${n1(y - R * .3)} L${n1(x + R)},${n1(y)} L${n1(x + R * .3)},${n1(y + R * .3)} L${n1(x)},${n1(y + R)} L${n1(x - R * .3)},${n1(y + R * .3)} L${n1(x - R)},${n1(y)} L${n1(x - R * .3)},${n1(y - R * .3)}Z" fill="#ffd23f"/>`;
      }
      fx.innerHTML = o;
    }
    function drawText() {
      const W = G.w, H = G.h, s = G.s, btnRow = G.btn + G.gap * 2;
      const left = G.cx + 48 * s, right = W - Math.max(8, W * .03);
      const top = G.ground + (H - G.ground) * .12, bot = H - btnRow;
      tally.hidden = heapOn;
      Object.assign(tally.style, { left: left + 'px', top: top + 'px', width: Math.max(10, right - left) + 'px', height: Math.max(10, bot - top) + 'px' });
      tally.textContent = t('of', { n: S.count, goal: S.goal });
      if (!heapOn) C.fit(tally, Math.min((bot - top) * .8, 160), 9);
      cheer.hidden = !heapOn;
      const cl = Math.max(8, W * .04), cr = W - Math.max(8, W * .04);
      Object.assign(cheer.style, { left: cl + 'px', top: top + 'px', width: (cr - cl) + 'px', height: Math.max(10, bot - top) + 'px' });
      if (!heapOn) return;
      // The reward, on one line, or on more when that makes it clearly bigger. Too long for the soil: the shell's banner has it.
      const max = Math.min((bot - top) * .8, 150);
      cheer.textContent = C.reward();
      cheer.classList.add('wrap');
      const two = C.fit(cheer, max, 9);
      cheer.classList.remove('wrap');
      let f = C.fit(cheer, max, 9);
      if (two > f * 1.15) { cheer.classList.add('wrap'); f = C.fit(cheer, max, 9); }
      C.banner(f < 11);
      if (f < 11) cheer.textContent = '';
    }

    // ---- Sounds ----
    const hup = () => { C.snd.tone({ f: 190, f2: 150, type: 'triangle', dur: .16, vol: .09 }); C.snd.noise({ type: 'lowpass', freq: 700, dur: .18, vol: .03, at: .02 }); };
    const steps = n => { for (let i = 0; i < n; i++) C.snd.tone({ f: 120 + (i % 2) * 30, type: 'sine', at: i * .11, dur: .06, vol: .05 }); };
    const squeak = () => { C.snd.tone({ f: 2200, f2: 3100, dur: .09, vol: .05 }); C.snd.tone({ f: 2500, f2: 3400, dur: .08, vol: .05, at: .12 }); };
    const popSnd = () => { C.snd.tone({ f: 380, f2: 110, dur: .25, vol: .14 }); C.snd.noise({ type: 'lowpass', freq: 900, dur: .35, vol: .08 }); };
    const thud = at => C.snd.noise({ type: 'lowpass', freq: 240, dur: .25, vol: .1, at });
    const yay = at => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.tone({ f, type: 'triangle', at: at + i * .1, dur: .45, vol: .06 })); C.snd.noise({ type: 'bandpass', freq: 1500, q: .5, dur: 1.2, vol: .045, attack: .2, at }); };

    // ---- Moving ----
    const anims = new Set();
    let turn = 0;   // goes up at each step and each redraw, so an ending that still plays stops
    function cancelAll() { turn++; anims.forEach(a => a.cancel()); anims.clear(); }
    function go(dur, fn, e) { const a = C.tween(S.rm ? 0 : dur, fn, e); anims.add(a); a.then(() => anims.delete(a)); return a; }
    const lerp = (a, b, k) => a + (b - a) * k;
    function mix(A, B, k) { return { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), r: lerp(A.r, B.r, k), s: lerp(A.s, B.s, k), flip: k < .5 ? (A.flip || 1) : (B.flip || 1), a: lerp(A.a ?? 1, B.a ?? 1, k) }; }
    function heave(strength = 1, dur = 380) {
      const n = S.count;
      return go(dur, (e, k) => {
        const w = Math.sin(k * Math.PI) * 6 * strength;
        for (let i = 0; i < n; i++) { const st = restState(i); st.r += w; place(helperEls[i], st); }
        const c = carrotRest(); c.r = Math.sin(k * Math.PI * 3) * 2 * strength; c.y -= Math.sin(k * Math.PI) * 3 * G.s * strength; placeCarrot(c);
      }, C.ease.lin);
    }
    function showName(i) {
      const st = restState(i), id = G.plan.pos[i].id, top = HELP[id].size * G.s;
      nameTag.textContent = t('pullTheCarrot.who.' + id);
      nameTag.style.fontSize = clamp(G.h * .045, 10, 34) + 'px';
      const half = nameTag.offsetWidth / 2 + 4;
      nameTag.style.left = clamp(st.x, half, Math.max(half, G.w - half)) + 'px';
      nameTag.style.top = Math.max(26, st.y - top - 6) + 'px';
      nameTag.classList.remove('show'); void nameTag.offsetWidth; nameTag.classList.add('show');
    }
    async function join(i) {
      const g = helperEls[i], st = restState(i), from = { ...st, x: G.w + 40 * G.s + HELP[G.plan.pos[i].id].size * G.s * .5, r: 0 };
      g.style.display = '';
      showName(i);
      if (S.rm) { place(g, st); hup(); C.busy(100); return; }
      C.busy(900);
      steps(4);
      const dist = from.x - st.x;
      await go(Math.min(800, 380 + dist * .6), (e, k) => {
        const m = mix(from, st, e);
        m.y -= Math.abs(Math.sin(k * Math.PI * 4)) * 5 * G.s;
        m.r = lerp(0, st.r, Math.max(0, (k - .7) / .3));
        place(g, m);
      }, C.ease.out);
      hup();
      heave(1);
    }
    async function leave(i) {
      const g = helperEls[i], st = restState(i);
      if (S.rm) { g.style.display = 'none'; return; }
      C.busy(700);
      const to = { ...st, x: G.w + 60 * G.s, r: 0, flip: -1, a: 0 };
      await go(700, (e, k) => { const m = mix({ ...st, flip: -1 }, to, e); m.y -= Math.abs(Math.sin(k * Math.PI * 4)) * 4 * G.s; m.a = 1 - Math.max(0, (k - .5) * 2); place(g, m); }, C.ease.inOut);
      if (S.count <= i) g.style.display = 'none';
    }
    async function finale() {
      const gg = turn, n = S.count, last = n - 1;
      C.busy(3600);
      if (S.rm) { syncStatic(); drawText(); squeak(); popSnd(); yay(.2); C.showAgain(0); return; }
      // 1. The mouse runs in and grabs on.
      const g = helperEls[last], st = restState(last), from = { ...st, x: G.w + 20, r: 0 };
      g.style.display = '';
      showName(last);
      squeak();
      await go(650, (e, k) => { const m = mix(from, st, e); m.y -= Math.abs(Math.sin(k * Math.PI * 7)) * 3 * G.s; place(g, m); }, C.ease.out);
      if (gg !== turn) return;
      // 2. Two big heaves.
      hup(); await heave(1.2, 420); if (gg !== turn) return;
      hup(); await heave(1.8, 480); if (gg !== turn) return;
      // 3. Pop! The carrot flies out and lands. Everyone tumbles back into a heap.
      popSnd();
      burst();
      const c0 = carrotRest(), c1 = carrotHeap();
      const carrotFly = go(1000, (e, k) => {
        const x = lerp(c0.x, c1.x, e), y = lerp(c0.y, c1.y, e) - Math.sin(k * Math.PI) * G.ground * .3, r = lerp(0, c1.r, e);
        placeCarrot({ x, y, r });
      }, C.ease.inOut);
      svg.querySelector('#hole').style.opacity = '1';
      svg.querySelector('#cracks').innerHTML = '';
      for (let i = 0; i < n; i++) {
        const A = restState(i), B = heapState(i);
        if (G.plan.pos[i].id === 'mouse') {
          go(1100, (e, k) => { const m = mix(A, B, e); m.y -= Math.sin(k * Math.PI) * G.ground * .4; m.r = k < 1 ? A.r - k * 360 : B.r; place(helperEls[i], m); }, C.ease.inOut);
          continue;
        }
        setTimeout(() => {
          if (gg !== turn) return;
          go(650, (e, k) => place(helperEls[i], mix(A, B, e)), C.ease.back);
        }, 60 + i * 45);
        if (i % 3 === 0) thud(.55 + i * .045);
      }
      await carrotFly;
      if (gg !== turn) return;
      thud(0);
      heapOn = true;
      await sleep(150);
      if (gg !== turn) return;
      mouseArt(true);
      place(helperEls[last], heapState(last));
      spotlight(true);
      squeak();
      stars(true);
      drawText();
      cheer.classList.remove('pop'); void cheer.offsetWidth; cheer.classList.add('pop');
      yay(.05);
      C.showAgain(700);
    }
    function burst() {
      if (S.rm) return;
      const fx = svg.querySelector('#fx'), s = G.s, r = Math.random;
      for (let i = 0; i < 16; i++) {
        const c = svgEl('circle', { cx: G.cx, cy: G.ground, r: Math.max(2, (2 + r() * 4) * s), fill: i % 3 ? 'var(--soil-1)' : 'var(--pebble)' });
        fx.appendChild(c);
        const dx = (r() - .5) * 160 * s, dy = -(40 + r() * 90) * s;
        c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px,${n1(dy)}px)`, opacity: 1, offset: .5 }, { transform: `translate(${n1(dx)}px,${n1(dy * .2 + 30 * s)}px)`, opacity: 0 }],
          { duration: 800 + r() * 300, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    }

    return {
      layout(w, hh) { cancelAll(); layout(w, hh); },
      render(o) {
        cancelAll();
        if (o.reason === 'again') {
          draw();
          if (!S.rm) { C.busy(700); carrotEl.firstChild.animate([{ transform: 'scale(1, .1)', opacity: 0 }, { transform: 'scale(1, 1.08)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 650, easing: 'ease-out' }); C.snd.tone({ f: 300, f2: 600, dur: .25, vol: .06 }); }
          return;
        }
        if (o.instant || o.dir === 0) { syncStatic(); drawText(); return; }
        if (o.dir > 0 && o.to === S.goal) { cracks(); drawText(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { syncStatic(); drawText(); return; }
        cracks(); drawText();
        if (o.dir > 0) { syncStatic(); helperEls[o.to - 1].style.display = ''; join(o.to - 1); }
        else { syncStatic(); helperEls[o.to].style.display = ''; place(helperEls[o.to], restState(o.to)); leave(o.to); C.snd.tone({ f: 330, f2: 260, dur: .15, vol: .04 }); }
      },
      bump(dir) { if (dir > 0 && heapOn && !S.rm) { yay(0); const m = helperEls[helperEls.length - 1]; const A = heapState(helperEls.length - 1); go(500, (e, k) => { const st = { ...A }; st.y -= Math.sin(k * Math.PI) * 22 * G.s; place(m, st); }, C.ease.lin); } },
      theme() { cancelAll(); draw(); },
      motion() { cancelAll(); draw(); },
      state() { return { cast: G.plan ? G.plan.ids : [], heap: heapOn, scale: G.s }; }
    };
  }
});
