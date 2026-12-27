/*
 * The drop.
 * A DJ deck builds a beat one layer at a time: drum, cymbals, claps, bass, piano, melody, and voices.
 * Each tap lights the next layer on the equalizer and plays two bars of the beat so far. Each layer's bar
 * jumps on its own rhythm, so the class can see the beat with the sound off.
 * A sleepy disco ball hangs above. It wakes up, and comes down a little with every step. One step before the
 * goal it trembles and asks "Ready?". At the goal: 3, 2, 1, a beat of silence, and the ball drops. It lands
 * with a boom, puts on sunglasses, spins, and throws lights everywhere while the whole beat plays.
 * New beat goes back to the top with the next style: Party, Arcade, then Hip-hop.
 */
Carrots.mode({
  key: 'the-drop',
  again: 'theDrop.again',
  banner: true,
  css: `
    /* ---- The drop ---- */
    :root {
      --wall-1: #fbf6ff; --wall-2: #e6dbff; --glow: #ff8fd0; --track: #e6ddf8; --chip-off: #f1ebfc; --chip-line: #cdbfee;
      --ic-off: #8b7cb5; --ic-on: #ffffff; --lbl-off: #7a6aa6; --lbl-on: #2a1d3d;
      --l0: #e3336b; --l1: #e8730c; --l2: #c78a00; --l3: #1c9d4e; --l4: #0b97b9; --l5: #3a5fe0; --l6: #9445e2;
      --deck: #2d2843; --deck-top: #3a3455; --deck-edge: #5f5786; --knob: #9d95c2; --knob-2: #6e6694; --platter: #4b4566; --vinyl: #121016; --groove: #2f2b38;
      --grout: #7b8498; --f1: #f6f8fc; --f2: #e0e5ef; --f3: #cbd2e0; --f4: #b2bbcd; --f5: #ebeef5; --ball-rim: #59617a; --cap: #8f97ab;
      --string: #8b81a8; --face: #261a38; --zz: #8b7cb5;
      --spk: #2d2843; --spk-edge: #4c456c; --cone-ring: #4a4366; --cone: #1a1724; --cone-2: #3b3652; --cone-cap: #5a5476;
      --beam1: #ff6fb5; --beam2: #34c6ff; --flash: #ffffff;
      --bubble-bg: #ffffff; --bubble-fg: #2a1d3d; --bubble-line: #c9baec; --big: #2a1d3d; --big-line: #ffffff;
      --rec-label: #ff4fa3;
    }
    :root[data-dark="1"] {
      --wall-1: #261843; --wall-2: #0b0716; --glow: #a64dff; --track: #221936; --chip-off: #1e1631; --chip-line: #3b2f59;
      --ic-off: #75689c; --ic-on: #160e24; --lbl-off: #8d80b4; --lbl-on: #ffffff;
      --l0: #ff5c8a; --l1: #ff9d33; --l2: #ffd23f; --l3: #3ee07a; --l4: #33d6f5; --l5: #7290ff; --l6: #c47eff;
      --deck: #19152a; --deck-top: #241f39; --deck-edge: #3f3863; --knob: #8a82b3; --knob-2: #574f7c; --platter: #332d4b; --vinyl: #09080c; --groove: #25222d;
      --grout: #5a6176; --f1: #dfe3eb; --f2: #c8cedb; --f3: #b0b8c8; --f4: #98a1b4; --f5: #d3d8e2; --ball-rim: #3a4157; --cap: #7b8397;
      --string: #5f5682; --face: #1c1330; --zz: #9a8dd0;
      --spk: #19152a; --spk-edge: #3b345c; --cone-ring: #2e2847; --cone: #0c0a12; --cone-2: #2b2642; --cone-cap: #403a5c;
      --beam1: #ff58ad; --beam2: #3cc8ff; --flash: #ffffff;
      --bubble-bg: #2c2148; --bubble-fg: #ffffff; --bubble-line: #54458a; --big: #ffffff; --big-line: #1a1030;
    }
    #win { background: linear-gradient(180deg, var(--wall-1), var(--wall-2)); }
    #stage { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
  
    /* The ball's faces and the party lights follow the window's state. */
    .face, .cheeks, .fxv, #shades { display: none; }
    #win[data-face="sleep"] .f-sleep, #win[data-face="awake"] .f-awake, #win[data-face="ready"] .f-ready, #win[data-face="party"] .f-party { display: inline; }
    #win[data-face="awake"] .cheeks, #win[data-face="ready"] .cheeks, #win[data-face="party"] .cheeks { display: inline; }
    #win[data-face="party"] #shades { display: inline; }
    #win[data-phase="party"] .fxv, #win[data-phase="after"] .fxv { display: inline; }
  
    .sway { transform-box: fill-box; transform-origin: 50% 0; animation: sway 3.6s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-1.3deg); } to { transform: rotate(1.3deg); } }
    #ballBody { transform-box: fill-box; transform-origin: 50% 55%; }
    #win[data-face="ready"] #ballBody { animation: tremble 2.6s ease-in-out infinite; }
    @keyframes tremble { 0%, 16%, 100% { transform: none; } 2% { transform: rotate(-5deg); } 5% { transform: rotate(5deg); } 8% { transform: rotate(-4deg); } 11% { transform: rotate(3deg); } 14% { transform: rotate(-1deg); } }
    #facets { animation: facets 2.4s linear infinite paused; }
    #win[data-phase="party"] #facets { animation-play-state: running; }
    #win[data-phase="after"] #facets { animation-duration: 9s; animation-play-state: running; }
    @keyframes facets { to { transform: translateX(var(--fw)); } }
    .zz { transform-box: fill-box; transform-origin: center; animation: zz 3s ease-in-out infinite; }
    .zz.z2 { animation-delay: 1s; } .zz.z3 { animation-delay: 2s; }
    @keyframes zz { 0% { opacity: 0; transform: translate(-20%, 30%) scale(.6); } 30%, 70% { opacity: 1; } 100% { opacity: 0; transform: translate(20%, -40%) scale(1.1); } }
    .spark { transform-box: fill-box; transform-origin: center; animation: twinkle 2.2s ease-in-out infinite; }
    .spark.s2 { animation-delay: .7s; } .spark.s3 { animation-delay: 1.4s; }
    @keyframes twinkle { 0%, 100% { transform: scale(.4); opacity: .4; } 50% { transform: scale(1); opacity: 1; } }
    #dotsIn { animation: turn 60s linear infinite; }
    #win[data-phase="party"] #dotsIn { animation-duration: 16s; }
    @keyframes turn { to { transform: rotate(360deg); } }
    .beam { transform-box: fill-box; animation: beam 5s ease-in-out infinite alternate; }
    .beam.bl { transform-origin: 0 0; } .beam.br { transform-origin: 100% 0; animation-delay: -2.5s; }
    #win[data-phase="after"] .beam { animation-duration: 11s; }
    @keyframes beam { from { transform: rotate(-12deg); } to { transform: rotate(10deg); } }
    #win[data-tp="1"] .rec, #win[data-phase="party"] .rec { animation: spin 1.8s linear infinite; }
    #win .rec.rev { animation: spinRev .45s ease-out; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes spinRev { to { transform: rotate(-200deg); } }
    body.rm .sway, body.rm #ballBody, body.rm #facets, body.rm .zz, body.rm .spark, body.rm #dotsIn, body.rm .beam, body.rm .rec, body.rm .lname, body.rm #bubble { animation: none !important; }
  
    /* The deck's screen: the count, then the payoff word. */
    #lcd {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      padding: 0 .25em; background: linear-gradient(180deg, #07120d, #0e2118); border: 2px solid #2f5646; color: #8dffc9;
      font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: .02em; pointer-events: none; line-height: 1;
      --pulse: 0; text-shadow: 0 0 calc(.16em + var(--pulse) * .45em) rgba(80, 255, 170, calc(.5 + var(--pulse) * .45));
      box-shadow: inset 0 0 1em rgba(60, 255, 160, .1), 0 2px 0 rgba(255, 255, 255, .06);
    }
    #lcd.tight { padding: 0 .08em; letter-spacing: 0; border-width: 1.5px; }
    #lcd.dance { color: #ffd9f1; text-shadow: 0 0 calc(.16em + var(--pulse) * .45em) rgba(255, 110, 200, calc(.6 + var(--pulse) * .4)); }
    .lname {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      color: var(--lbl-off); font-weight: 650; pointer-events: none; line-height: 1.1;
    }
    .lname.on { color: var(--lbl-on); font-weight: 850; }
    .lname.pop { animation: lblPop .5s cubic-bezier(.2, .9, .3, 1.4); }
    @keyframes lblPop { from { transform: scale(.6); } to { transform: none; } }
    #bubble {
      position: absolute; box-sizing: border-box; padding: .28em .62em; border-radius: .9em; background: var(--bubble-bg); color: var(--bubble-fg);
      border: 2px solid var(--bubble-line); font-weight: 850; pointer-events: none; box-shadow: 0 4px 14px rgba(40, 20, 80, .18);
    }
    #bubble .btxt { display: block; white-space: nowrap; overflow: hidden; line-height: 1.15; }
    #bubble::after {
      content: ""; position: absolute; top: 50%; width: .5em; height: .5em; background: var(--bubble-bg); border: 2px solid var(--bubble-line);
      transform: translateY(-50%) rotate(45deg);
    }
    #bubble.r::after { left: -.33em; border-width: 0 0 2px 2px; }
    #bubble.l::after { right: -.33em; border-width: 2px 2px 0 0; }
    #bubble.show { animation: lblPop .45s cubic-bezier(.2, .9, .3, 1.4); }
    #bubble[hidden], #big[hidden] { display: none; }
    #big {
      position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none;
      font-weight: 900; line-height: 1; color: var(--big); font-variant-numeric: tabular-nums;
      text-shadow: 0 0 .05em var(--big-line), 0 0 .05em var(--big-line), 0 0 .05em var(--big-line), 0 .05em .16em rgba(0, 0, 0, .35);
    }
  `,
  html: `
    <svg id="stage" aria-hidden="true"></svg>
    <div id="labels" aria-hidden="true"></div>
    <div id="bubble" hidden><span class="btxt"></span></div>
    <div id="big" aria-hidden="true" hidden></div>
    <div id="lcd"></div>
  `,
  start(C) {
    'use strict';
    // The window's own marks for the CSS.
    document.getElementById('win').setAttribute('data-phase', 'rest');
    document.getElementById('win').setAttribute('data-face', 'sleep');
    const { S, t, clamp, sleep } = C, snd = C.snd;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('stage'), lcd = $('lcd'), bubble = $('bubble'), bubbleTxt = bubble.querySelector('.btxt'), big = $('big'), labelBox = $('labels');
    const n1 = v => Math.round(v * 10) / 10;
    const N = 7, REST = .42;
    // At the goal every bar rests high, so the payoff reads full even when nothing moves.
    const restAt = () => S.count === S.goal ? .8 : REST;

    // ---- The beats: 32 sixteenth steps (two bars), four chords of eight steps each ----
    const STYLES = {
      party: { bpm: 124, swing: 0, label: '#ff4fa3',
        roots: [45, 41, 48, 43], pad: [[64, 69, 72], [65, 69, 72], [64, 67, 72], [62, 67, 71]], kv: [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]],
        kick: 'x...x...x...x...x...x...x...x...', hat: '.oxo.oxo.oxo.oxo.oxo.oxo.oxo.oxo', clap: '....x.......x.......x.......x...',
        bass: [[2, 0, 2], [6, 12, 2], [10, 0, 2], [14, 12, 2], [18, 0, 2], [22, 12, 2], [26, 0, 2], [30, 12, 2]],
        keys: c => [[c * 8 + 3, 1], [c * 8 + 6, 2]],
        lead: [[0, 76, 3], [3, 79, 1], [4, 76, 2], [6, 74, 2], [8, 72, 3], [11, 74, 1], [12, 72, 2], [14, 69, 2], [16, 72, 3], [19, 76, 1], [20, 74, 2], [22, 72, 2], [24, 71, 3], [27, 72, 1], [28, 74, 4]] },
      arcade: { bpm: 140, swing: 0, label: '#3ee07a',
        roots: [48, 45, 41, 43], pad: [[64, 67, 72], [64, 69, 72], [65, 69, 72], [62, 67, 71]], arp: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],
        kick: 'x.....x.x.......x.....x.x.......', hat: 'x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.', clap: '....x.......x.......x.......x...',
        bass: Array.from({ length: 16 }, (_, i) => [i * 2, i % 2 ? 12 : 0, 2]),
        lead: [[0, 76, 2], [2, 79, 2], [4, 84, 2], [6, 79, 2], [8, 81, 3], [11, 79, 1], [12, 76, 4], [16, 77, 2], [18, 81, 2], [20, 84, 2], [22, 81, 2], [24, 83, 3], [27, 81, 1], [28, 79, 4]] },
      hiphop: { bpm: 90, swing: .17, label: '#ffb02e',
        roots: [38, 43, 46, 45], pad: [[62, 65, 69], [62, 67, 70], [62, 65, 70], [61, 64, 69]], kv: [[53, 57, 60, 64], [53, 57, 58, 62], [57, 58, 62, 65], [55, 57, 61, 64]],
        kick: 'x......x..x.....x.........x..x..', hat: 'x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.', clap: '....x.......x.......x.......x...',
        bass: [[0, 0, 6], [7, 0, 2], [10, 0, 5], [16, 0, 8], [26, 0, 3], [29, 0, 3]],
        keys: c => c === 3 ? [[24, 5], [30, 2]] : [[c * 8, 6]],
        lead: [[2, 74, 2], [4, 77, 3], [7, 74, 1], [8, 79, 3], [11, 77, 1], [12, 74, 4], [18, 77, 2], [20, 81, 3], [23, 77, 1], [24, 76, 3], [27, 73, 1], [28, 69, 4]] }
    };
    const KEYS = Object.keys(STYLES), LAYERS = ['drum', 'cymbals', 'claps', 'bass', 'piano', 'melody', 'voices'];
    let style = 'party', EV = null;
    const STY = () => STYLES[style];
    function makeEvents() {
      const st = STY(), ev = [[], [], [], [], [], [], []];
      const drum = (i, str) => [...str].forEach((ch, k) => { if (ch === 'x') ev[i].push({ s: k, v: 1, l: 0 }); else if (ch === 'o') ev[i].push({ s: k, v: .45, l: 0 }); });
      drum(0, st.kick); drum(1, st.hat); drum(2, st.clap);
      st.bass.forEach(([k, oct, l]) => ev[3].push({ s: k, v: 1, l, n: st.roots[k >> 3] + oct }));
      for (let c = 0; c < 4; c++) {
        if (st.arp) for (let k = 0; k < 8; k++) ev[4].push({ s: c * 8 + k, v: k % 2 ? .6 : .85, l: 1, n: st.arp[c][k % 4] });
        else st.keys(c).forEach(([k, l]) => ev[4].push({ s: k, v: 1, l, n: st.kv[k >> 3] }));
        ev[6].push({ s: c * 8, v: 1, l: 8, n: st.pad[c] });
      }
      st.lead.forEach(([k, n, l]) => ev[5].push({ s: k, v: 1, l, n }));
      const at = ev.map(list => { const a = new Array(32).fill(null); list.forEach(e => { a[e.s] = e; }); return a; });
      EV = { ev, at };
    }

    // ---- Sound: every note is made by the browser ----
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const stepS = () => 60 / STY().bpm / 4;
    let nb = null;
    function noiseBuf(c) { if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } return nb; }
    function newBus() { const c = snd.ac(); if (!c) return null; const g = c.createGain(); g.gain.value = 1; g.connect(snd.out); return g; }
    function fadeBus(b, slow) { if (!b) return; try { b.gain.setTargetAtTime(0, snd.ctx.currentTime, slow ? .2 : .015); } catch (e) { /* ignore */ } setTimeout(() => { try { b.disconnect(); } catch (e) { /* ignore */ } }, slow ? 1500 : 300); }
    function flute(f, at, dur, vol, d) {
      const c = snd.ac(); if (!c) return;
      const t0 = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * .008; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .06); g.gain.setValueAtTime(vol, t0 + Math.max(.07, dur - .08)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur + .12);
      o.connect(g); g.connect(d || snd.out); o.start(t0); lfo.start(t0); o.stop(t0 + dur + .2); lfo.stop(t0 + dur + .2);
      snd.noise({ freq: f * 2, q: 2, dur: .08, vol: vol * .25, at, dest: d });
    }
    // The voices: a choir "aah", made by shaping buzzy tones.
    function choir(notes, at, dur, g, d) {
      const c = snd.ac(); if (!c) return;
      const id = style, t0 = c.currentTime + at, end = t0 + dur, out = c.createGain(), vol = (id === 'hiphop' ? .1 : .12) * g;
      out.gain.setValueAtTime(.0001, t0); out.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.3, dur * .35)); out.gain.setValueAtTime(vol, Math.max(t0 + .31, end - .15)); out.gain.exponentialRampToValueAtTime(.0001, end + .2);
      const sum = c.createGain();
      (id === 'hiphop' ? [420, 820] : id === 'arcade' ? [650, 1100] : [760, 1150]).forEach((f, j) => { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = j ? 5 : 3.5; sum.connect(bp); bp.connect(out); });
      out.connect(d || snd.out);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = 9; lfo.connect(lg);
      notes.forEach((n, j) => { const o = c.createOscillator(); o.type = id === 'arcade' ? 'square' : 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = (j - 1) * 5; lg.connect(o.detune); o.connect(sum); o.start(t0); o.stop(end + .3); });
      lfo.start(t0); lfo.stop(end + .3);
    }
    // One player for each layer: (event, seconds from now, gain, bus).
    const PLAY = [
      (e, at, g, d) => {
        const id = style;
        snd.tone({ f: id === 'hiphop' ? 120 : 155, f2: id === 'arcade' ? 55 : 42, glide: .13, dur: id === 'hiphop' ? .55 : .4, vol: (id === 'hiphop' ? .5 : .45) * g * e.v, at, dest: d, type: id === 'arcade' ? 'triangle' : 'sine', attack: .002 });
        snd.noise({ type: 'highpass', freq: 2500, dur: .015, vol: .05 * g, at, dest: d });
      },
      (e, at, g, d) => {
        const open = e.v >= 1 && style === 'party';
        snd.noise({ type: 'highpass', freq: style === 'arcade' ? 6000 : 7500, q: .8, dur: open ? .11 : .035, vol: (open ? .075 : .065) * g * e.v, at, dest: d });
      },
      (e, at, g, d) => {
        if (style === 'party') { [0, .011, .022].forEach(o => snd.noise({ freq: 1500, q: .8, dur: .02, vol: .34 * g * e.v, at: at + o, dest: d })); snd.noise({ freq: 1300, q: .7, dur: .18, vol: .26 * g * e.v, at: at + .03, dest: d }); }
        else if (style === 'arcade') { snd.noise({ freq: 2800, q: .6, dur: .1, vol: .28 * g * e.v, at, dest: d }); snd.tone({ f: 240, f2: 120, dur: .07, vol: .1 * g * e.v, type: 'square', at, dest: d }); }
        else { snd.noise({ freq: 1900, q: .5, dur: .2, vol: .3 * g * e.v, at, dest: d }); snd.tone({ f: 200, f2: 150, dur: .1, vol: .14 * g * e.v, type: 'triangle', at, dest: d }); }
      },
      (e, at, g, d) => {
        const dur = e.l * stepS() * .92;
        if (style === 'hiphop') { snd.tone({ f: mtof(e.n), dur, vol: .2 * g, at, dest: d, type: 'sine', attack: .01 }); snd.tone({ f: mtof(e.n), dur: dur * .8, vol: .08 * g, at, dest: d, type: 'sawtooth', lp: 900, attack: .01 }); }
        else snd.tone({ f: mtof(e.n), dur, vol: (style === 'arcade' ? .26 : .22) * g, at, dest: d, type: style === 'arcade' ? 'triangle' : 'sawtooth', lp: 1100, attack: .005 });
      },
      (e, at, g, d) => {
        if (style === 'arcade') snd.tone({ f: mtof(e.n), dur: stepS() * .9, vol: .045 * g * e.v, at, dest: d, type: 'square', lp: 3000 });
        else if (style === 'hiphop') e.n.forEach(n => { snd.tone({ f: mtof(n), dur: e.l * stepS() * 1.1, vol: .06 * g, at, dest: d, type: 'sine', attack: .008 }); snd.tone({ f: mtof(n + 12), dur: .25, vol: .01 * g, at, dest: d, type: 'triangle' }); });
        else e.n.forEach(n => snd.tone({ f: mtof(n), dur: .26 + e.l * .05, vol: .07 * g, at, dest: d, type: 'triangle', attack: .003 }));
      },
      (e, at, g, d) => {
        const dur = e.l * stepS() * .95;
        if (style === 'arcade') snd.tone({ f: mtof(e.n), dur, vol: .065 * g, at, dest: d, type: 'square', lp: 4000 });
        else if (style === 'hiphop') flute(mtof(e.n), at, dur, .1 * g, d);
        else [-7, 7].forEach(dt => snd.tone({ f: mtof(e.n), dur, vol: .055 * g, at, dest: d, type: 'sawtooth', lp: 2600, detune: dt }));
      },
      (e, at, g, d) => choir(e.n, at, e.l * stepS(), g, d)
    ];
    function crash(at, d, v = 1) { snd.noise({ type: 'highpass', freq: 4500, q: .5, dur: 1.6, vol: .08 * v, at, dest: d }); snd.noise({ freq: 9000, q: .8, dur: .9, vol: .04 * v, at, dest: d }); }
    function boom(at, d) { snd.tone({ f: 90, f2: 30, glide: .8, dur: 1.1, vol: .5, at, dest: d, attack: .003 }); }
    function riser(at, dur, d) {
      const c = snd.ac(); if (!c) return;
      const t0 = c.currentTime + at, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noiseBuf(c); src.loop = true; f.type = 'bandpass'; f.Q.value = 3;
      f.frequency.setValueAtTime(400, t0); f.frequency.exponentialRampToValueAtTime(7000, t0 + dur);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.09, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + .02);
      src.connect(f); f.connect(g); g.connect(d || snd.out); src.start(t0); src.stop(t0 + dur + .05);
      const o = c.createOscillator(), lp = c.createBiquadFilter(), og = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(880, t0 + dur); lp.type = 'lowpass'; lp.frequency.value = 1800;
      og.gain.setValueAtTime(.0001, t0); og.gain.exponentialRampToValueAtTime(.035, t0 + dur); og.gain.linearRampToValueAtTime(0, t0 + dur + .02);
      o.connect(lp); lp.connect(og); og.connect(d || snd.out); o.start(t0); o.stop(t0 + dur + .05);
    }
    function roll(d) {
      const b = 60 / STY().bpm, times = [];
      for (let i = 0; i < 8; i++) times.push(i * b / 4);
      for (let i = 0; i < 8; i++) times.push(2 * b + i * b / 8);
      times.forEach((tt, i) => PLAY[2]({ v: 1 }, tt, .25 + .75 * i / times.length, d));
    }
    const airhorn = () => [[0, .1], [.14, .1], [.28, .1], [.42, .5]].forEach(([o, dd]) => [466, 470, 233].forEach((f, j) => snd.tone({ f: f * 1.04, f2: f, glide: .05, dur: dd, vol: j === 2 ? .03 : .04, at: o, type: 'sawtooth', lp: 2200, attack: .01 })));
    const scratch = () => { snd.noise({ freq: 700, freq2: 2600, q: 2, dur: .12, vol: .07 }); snd.noise({ freq: 2400, freq2: 500, q: 2, dur: .14, vol: .07, at: .12 }); snd.tone({ f: 220, f2: 660, glide: .12, dur: .13, vol: .03, type: 'sawtooth', lp: 1500 }); snd.tone({ f: 600, f2: 180, glide: .14, dur: .15, vol: .03, type: 'sawtooth', lp: 1500, at: .12 }); };
    const tapeStop = () => { STY().pad[0].forEach(n => snd.tone({ f: mtof(n - 12), f2: mtof(n - 12) * .2, glide: .7, dur: .75, vol: .04, type: 'sawtooth', lp: 1200 })); snd.tone({ f: 120, f2: 30, glide: .6, dur: .65, vol: .2 }); };
    const zip = () => { snd.noise({ freq: 500, freq2: 4000, q: 1.5, dur: .45, vol: .05 }); snd.tone({ f: 300, f2: 1200, glide: .4, dur: .45, vol: .04, type: 'triangle' }); };

    // ---- The transport: plays the beat in time, and drives the lights ----
    const TP = { on: false, full: false, t0: 0, stepMs: 125, next: 0, end: 0, timer: 0, bus: null };
    let cdBus = null;
    function tpStart(bars, full) {
      if (TP.on && TP.full === full && !full) {
        const cur = Math.floor((performance.now() - TP.t0) / TP.stepMs);
        TP.end = Math.max(TP.end, (Math.floor(Math.max(0, cur) / 16) + 2) * 16);
        return;
      }
      tpStop(true);
      Object.assign(TP, { on: true, full, stepMs: stepS() * 1000, t0: performance.now() + 40, next: 0, end: bars * 16, bus: newBus() });
      win.dataset.tp = '1';
      TP.timer = setInterval(tpTick, 25);
      tpTick();
      loop();
    }
    function tpTick() {
      const now = performance.now();
      while (TP.on && TP.next <= TP.end) {
        const k = TP.next;
        let when = TP.t0 + k * TP.stepMs;
        if (k % 2) when += STY().swing * TP.stepMs;
        if (when > now + 120) break;
        const at = Math.max(0, (when - now) / 1000);
        if (k === TP.end) { if (TP.full) ending(at); }
        else {
          for (let i = 0; i < N; i++) { const e = EV.at[i][k % 32]; if (e && levels[i] > 0) PLAY[i](e, at, levels[i], TP.bus); }
          if (TP.full && k > 0 && k % 64 === 0) crash(at, TP.bus, .7);
        }
        TP.next++;
      }
      if (TP.on && now > TP.t0 + TP.end * TP.stepMs + 200) {
        const full = TP.full, b = TP.bus;
        TP.bus = null; tpStop(false); fadeBus(b, true);
        if (full && S.count === S.goal && phase === 'party') setPhase('after');
      }
    }
    function ending(at) {
      PLAY[0]({ v: 1 }, at, 1, TP.bus);
      STY().pad[0].forEach(n => snd.tone({ f: mtof(n), dur: 1.6, vol: .05, type: 'triangle', at, dest: TP.bus }));
      crash(at, TP.bus);
    }
    function tpStop(hard) {
      clearInterval(TP.timer); TP.timer = 0;
      if (TP.bus && hard) fadeBus(TP.bus, false);
      TP.bus = null;
      const was = TP.on;
      TP.on = false; win.dataset.tp = '0';
      if (was) loop();
    }
    // How strong a layer is right now, from its last note.
    const DEC = [2.2, .9, 2, 1, 1, 1, 1];
    function env(i, pos) {
      const at = EV.at[i], k0 = Math.floor(pos);
      for (let k = k0; k > k0 - 32 && k >= 0; k--) {
        const e = at[k % 32];
        if (!e) continue;
        const dt = pos - k;
        if (e.l > 0) return dt < e.l ? e.v * (.6 + .4 * Math.exp(-dt / 1.2)) : e.v * .6 * Math.exp(-(dt - e.l) / .9);
        return e.v * Math.exp(-dt / DEC[i]);
      }
      return 0;
    }

    // ---- State ----
    let G = {}, E = {}, levels = new Array(N).fill(0), phase = 'rest', ballBase = 0, bob = 0, ballTween = null;
    const cur = new Array(N).fill(0), peak = new Array(N).fill(0), burstT = new Array(N).fill(-1e9);
    const lvl = n => { const q = S.goal <= 1 ? 1 : Math.min(1, n / (S.goal - 1)); return Array.from({ length: N }, (_, i) => clamp(Math.round((q * N - i) * 1000) / 1000, 0, 1)); };
    const ballYAt = n => n >= S.goal ? G.yFinal : G.y0 + (G.y1 - G.y0) * Math.min(1, n / Math.max(1, S.goal - 1));
    const faceFor = () => S.count >= S.goal ? 'party' : S.count === 0 ? 'sleep' : S.count === S.goal - 1 ? 'ready' : 'awake';
    const setPhase = p => { phase = p; win.dataset.phase = p; };
    const setFace = f => { win.dataset.face = f; };

    // ---- Pictures ----
    const ICONS = [
      '<ellipse cx="12" cy="12" rx="8" ry="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 12v5.5c0 1.7 3.6 3 8 3s8-1.3 8-3V12" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M5.5 14.5 9 19l3-4.5 3 4.5 3.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M4.5 3.5l8.5 6M19.5 3.5 11 9.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4.5" cy="3.5" r="1.8" fill="currentColor"/><circle cx="19.5" cy="3.5" r="1.8" fill="currentColor"/>',
      '<path d="M12 7v14M8 21.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="12" cy="7" rx="9.5" ry="2.4" fill="currentColor"/><ellipse cx="12" cy="11" rx="9.5" ry="2.4" fill="currentColor"/><circle cx="12" cy="4" r="1.5" fill="currentColor"/>',
      '<rect x="5.3" y="8" width="7" height="13.5" rx="3.5" transform="rotate(-13 8.8 14.75)" fill="currentColor"/><rect x="11.7" y="8" width="7" height="13.5" rx="3.5" transform="rotate(13 15.2 14.75)" fill="currentColor"/><rect x="2.2" y="12" width="3.2" height="6.6" rx="1.6" transform="rotate(-38 3.8 15.3)" fill="currentColor"/><rect x="18.6" y="12" width="3.2" height="6.6" rx="1.6" transform="rotate(38 20.2 15.3)" fill="currentColor"/><path d="M12 1.5v3.2M6.6 2.8l1.6 2.6M17.4 2.8l-1.6 2.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
      '<path d="M2 12c2.5-8 5.5-8 8 0s5.5 8 8 0c.9-2.9 2.4-4.5 4-4.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
      '<rect x="2.5" y="5" width="19" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.8 12v7M15.2 12v7" stroke="currentColor" stroke-width="1.8"/><rect x="7" y="5" width="3.6" height="8" rx=".6" fill="currentColor"/><rect x="13.4" y="5" width="3.6" height="8" rx=".6" fill="currentColor"/>',
      '<path d="M9 18V6.5l11-2.7v12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><ellipse cx="6.3" cy="18" rx="3.2" ry="2.5" fill="currentColor"/><ellipse cx="17.3" cy="15.8" rx="3.2" ry="2.5" fill="currentColor"/>',
      '<rect x="8.3" y="2" width="7.4" height="11.5" rx="3.7" fill="currentColor"/><path d="M5.3 10.5a6.7 6.7 0 0 0 13.4 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 17.2v4M8.3 21.6h7.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    ];
    const FACET = (() => { const r = C.rng(5), a = []; for (let i = 0; i < 81; i++) a.push(r()); return a; })();
    function facetsSvg(R) {
      const n = 9, ts = 2 * R / n, gr = Math.max(.7, ts * .09), greys = ['var(--f1)', 'var(--f2)', 'var(--f3)', 'var(--f4)', 'var(--f5)'];
      const ys = Array.from({ length: n + 1 }, (_, k) => R * Math.sin(-Math.PI / 2 + k * Math.PI / n));
      let o = '';
      for (let copy = 0; copy < 2; copy++) for (let row = 0; row < n; row++) for (let c = 0; c < n; c++) {
        const v = FACET[row * n + c], x = -R + copy * 2 * R + c * ts, y = ys[row], hh = ys[row + 1] - ys[row];
        const fill = v > .94 ? 'var(--l4)' : v > .89 ? 'var(--l0)' : v > .85 ? 'var(--l2)' : greys[Math.floor(v / .85 * 5) % 5];
        o += `<rect x="${n1(x + gr / 2)}" y="${n1(y + gr / 2)}" width="${n1(ts - gr)}" height="${n1(Math.max(.5, hh - gr))}" fill="${fill}"/>`;
      }
      return o;
    }
    function faceSvg(R) {
      const ex = R * .36, ey = R * .02, sw = Math.max(1.3, R * .06), F = 'var(--face)';
      const closed = (x, up) => `<path d="M${n1(x - R * .15)},${n1(ey)} q${n1(R * .15)},${n1((up ? -1 : 1) * R * .13)} ${n1(R * .3)},0" stroke="${F}" stroke-width="${n1(sw)}" fill="none" stroke-linecap="round"/>`;
      const open = (x, k, lx, ly) => `<ellipse cx="${n1(x)}" cy="${n1(ey)}" rx="${n1(R * .15 * k)}" ry="${n1(R * .19 * k)}" fill="#fff" stroke="${F}" stroke-width="${n1(sw * .6)}"/>` +
        `<circle cx="${n1(x + lx * R)}" cy="${n1(ey + ly * R)}" r="${n1(R * (k > 1 ? .075 : .088))}" fill="${F}"/><circle cx="${n1(x + lx * R + R * .03)}" cy="${n1(ey + ly * R - R * .035)}" r="${n1(R * .028)}" fill="#fff"/>`;
      const brow = x => `<path d="M${n1(x - R * .14)},${n1(ey - R * .3)} q${n1(R * .14)},${n1(-R * .11)} ${n1(R * .28)},0" stroke="${F}" stroke-width="${n1(sw * .8)}" fill="none" stroke-linecap="round"/>`;
      return `<g class="cheeks"><ellipse cx="${n1(-R * .58)}" cy="${n1(R * .27)}" rx="${n1(R * .13)}" ry="${n1(R * .08)}" fill="#ff7fab" opacity=".6"/><ellipse cx="${n1(R * .58)}" cy="${n1(R * .27)}" rx="${n1(R * .13)}" ry="${n1(R * .08)}" fill="#ff7fab" opacity=".6"/></g>` +
        `<g class="face f-sleep">${closed(-ex) + closed(ex)}<ellipse cx="0" cy="${n1(R * .42)}" rx="${n1(R * .07)}" ry="${n1(R * .09)}" fill="${F}"/></g>` +
        `<g class="face f-awake">${open(-ex, 1, .02, .06) + open(ex, 1, -.02, .06)}<path d="M${n1(-R * .2)},${n1(R * .36)} Q0,${n1(R * .54)} ${n1(R * .2)},${n1(R * .36)}" stroke="${F}" stroke-width="${n1(sw)}" fill="none" stroke-linecap="round"/></g>` +
        `<g class="face f-ready">${open(-ex, 1.2, 0, 0) + open(ex, 1.2, 0, 0) + brow(-ex) + brow(ex)}<ellipse cx="0" cy="${n1(R * .47)}" rx="${n1(R * .11)}" ry="${n1(R * .14)}" fill="${F}"/></g>` +
        `<g class="face f-party">${closed(-ex, true) + closed(ex, true)}<path d="M${n1(-R * .34)},${n1(R * .28)} Q0,${n1(R * .82)} ${n1(R * .34)},${n1(R * .28)}Z" fill="${F}"/>` +
        `<path d="M${n1(-R * .29)},${n1(R * .3)} H${n1(R * .29)} L${n1(R * .25)},${n1(R * .37)} H${n1(-R * .25)}Z" fill="#fff"/><ellipse cx="0" cy="${n1(R * .47)}" rx="${n1(R * .13)}" ry="${n1(R * .06)}" fill="#ff7aa2"/></g>`;
    }
    function shadesSvg(R) {
      const y = -R * .02, lh = R * .3, lw = R * .5, sw = Math.max(1, R * .03);
      const lens = x => `<rect x="${n1(x)}" y="${n1(y - lh * .5)}" width="${n1(lw)}" height="${n1(lh)}" rx="${n1(lh * .38)}" fill="#120f18" stroke="#000" stroke-width="${n1(sw)}"/>` +
        `<path d="M${n1(x + lw * .18)},${n1(y + lh * .18)} l${n1(lw * .22)},${n1(-lh * .5)}" stroke="#fff" stroke-width="${n1(Math.max(1, R * .04))}" stroke-linecap="round" opacity=".7"/>`;
      return lens(-R * .62) + lens(R * .12) +
        `<rect x="${n1(-R * .14)}" y="${n1(y - lh * .42)}" width="${n1(R * .28)}" height="${n1(lh * .2)}" rx="${n1(lh * .1)}" fill="#120f18"/>` +
        `<path d="M${n1(-R * .62)},${n1(y - lh * .3)} L${n1(-R * .94)},${n1(y - lh * .5)} M${n1(R * .62)},${n1(y - lh * .3)} L${n1(R * .94)},${n1(y - lh * .5)}" stroke="#120f18" stroke-width="${n1(Math.max(1.2, R * .05))}" stroke-linecap="round"/>`;
    }
    const star = (x, y, r, cls) => `<path class="${cls}" d="M${n1(x)},${n1(y - r)} Q${n1(x + r * .16)},${n1(y - r * .16)} ${n1(x + r)},${n1(y)} Q${n1(x + r * .16)},${n1(y + r * .16)} ${n1(x)},${n1(y + r)} Q${n1(x - r * .16)},${n1(y + r * .16)} ${n1(x - r)},${n1(y)} Q${n1(x - r * .16)},${n1(y - r * .16)} ${n1(x)},${n1(y - r)}Z" fill="#fff"/>`;

    function geometry(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const m = Math.min(w, hh), pad = Math.round(clamp(m * .03, 4, 20));
      const rowH = Math.round(Math.max(btn + 4, clamp(hh * .125, 22, 112)));
      const rowY = hh - pad - rowH;
      const recH = hh >= 300 && w >= 300 ? Math.round(clamp(hh * .08, 18, 72)) : 0;
      const deckTop = Math.round(rowY - (recH ? recH + pad * .6 : pad * .8));
      const colW = Math.min((w - pad * 4) / (N + (N - 1) * .28), hh * .15, 150);
      const colGap = colW * .28, eqW = colW * N + colGap * (N - 1), eqX = (w - eqW) / 2;
      const chip = Math.round(clamp(Math.min(colW * .78, hh * .085), 12, 64));
      const labelH = colW >= 72 && hh >= 420 ? Math.round(clamp(colW * .2, 14, 30)) : 0;
      const eqBot = deckTop - Math.max(3, pad * .5);
      const chipY = eqBot - labelH - (labelH ? pad * .3 : 0) - chip;
      const barBot = chipY - Math.max(3, pad * .45);
      let barTop = Math.round(Math.max(pad * 1.5, hh * .1));
      const nSeg = clamp(Math.round((barBot - barTop) / clamp(colW * .26, 5, 30)), 5, 20), per = (barBot - barTop) / nSeg;
      const R = Math.round(clamp(Math.min(w * .16, deckTop * .24), 11, 150));
      const y0 = R * .45, yFinal = clamp(deckTop * .48, R + pad, deckTop - R - pad), y1 = y0 + (yFinal - y0) * .5;
      const side = eqX - pad * 2;
      let spk = null;
      if (side >= Math.max(48, hh * .14)) { const sw = Math.min(side - pad, (deckTop - barTop) * .6, 260); spk = { w: sw, h: Math.min(sw * 1.7, deckTop - pad * 2) }; }
      return { w, h: hh, btn, gap, pad, rowH, rowY, recH, deckTop, colW, colGap, eqW, eqX, chip, labelH, eqBot, chipY, barBot, barTop, nSeg, per, R, y0, y1, yFinal, spk, cx: w / 2 };
    }
    const colX = i => G.eqX + i * (G.colW + G.colGap);

    function build() {
      const g = G, w = g.w, hh = g.h, R = g.R;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const segGap = Math.max(1.4, g.per * .22), segH = g.per - segGap;
      let o = `<defs>
        <radialGradient id="glowG"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
        <linearGradient id="beam1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--beam1)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--beam1)" stop-opacity="0"/></linearGradient>
        <linearGradient id="beam2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--beam2)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--beam2)" stop-opacity="0"/></linearGradient>
        <radialGradient id="ballShade" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#1a1f35" stop-opacity=".22"/><stop offset="1" stop-color="#1a1f35" stop-opacity=".6"/></radialGradient>
        <radialGradient id="coneG" cx=".42" cy=".38" r=".7"><stop offset="0" style="stop-color:var(--cone-2)"/><stop offset="1" style="stop-color:var(--cone)"/></radialGradient>
        <clipPath id="ballClip"><circle r="${R}"/></clipPath>
        <pattern id="segP" patternUnits="userSpaceOnUse" x="0" y="${n1(g.barBot % g.per)}" width="${w}" height="${n1(g.per)}"><rect x="0" y="${n1(segGap)}" width="${w}" height="${n1(segH)}" fill="#fff"/></pattern>
        <mask id="segM" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${hh}"><rect width="${w}" height="${hh}" fill="url(#segP)"/></mask>
        ${Array.from({ length: N }, (_, i) => `<clipPath id="cf${i}"><rect id="cfr${i}" x="${n1(colX(i) + g.colW / 2 - g.chip / 2)}" y="${g.chipY + g.chip}" width="${g.chip}" height="0"/></clipPath>`).join('')}
      </defs>`;
      // Party lights behind everything.
      const bx = w * .03, bh = g.deckTop;
      o += `<g class="fxv"><ellipse cx="${n1(g.cx)}" cy="${n1(g.yFinal)}" rx="${n1(w * .62)}" ry="${n1(hh * .62)}" fill="url(#glowG)"/>
        <polygon class="beam bl" points="${n1(bx)},-4 ${n1(bx + w * .16)},${bh} ${n1(bx + w * .4)},${bh}" fill="url(#beam1)"/>
        <polygon class="beam br" points="${n1(w - bx)},-4 ${n1(w - bx - w * .16)},${bh} ${n1(w - bx - w * .4)},${bh}" fill="url(#beam2)"/></g>`;
      // Speakers, when there is room beside the lights.
      if (g.spk) [0, 1].forEach(j => {
        const sw = g.spk.w, sh = g.spk.h, cx = j ? (g.eqX + g.eqW + w) / 2 : g.eqX / 2, x = cx - sw / 2, y = g.deckTop - sh, wr = sw * .38, wy = y + sh - sw * .52;
        o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(sw)}" height="${n1(sh)}" rx="${n1(sw * .08)}" fill="var(--spk)" stroke="var(--spk-edge)" stroke-width="${n1(Math.max(1.5, sw * .02))}"/>`;
        o += `<circle cx="${n1(cx)}" cy="${n1(wy)}" r="${n1(wr)}" fill="var(--cone-ring)"/><g id="cone${j}" data-x="${n1(cx)}" data-y="${n1(wy)}" transform="translate(${n1(cx)} ${n1(wy)})"><circle r="${n1(wr * .86)}" fill="url(#coneG)"/><circle r="${n1(wr * .3)}" fill="var(--cone-cap)"/></g>`;
        if (sh > sw * 1.45) o += `<circle cx="${n1(cx)}" cy="${n1(y + sw * .3)}" r="${n1(sw * .15)}" fill="var(--cone-ring)"/><circle cx="${n1(cx)}" cy="${n1(y + sw * .3)}" r="${n1(sw * .1)}" fill="url(#coneG)"/>`;
      });
      // The equalizer: one column for each layer.
      let tracks = '', bars = '', caps = '', chips = '';
      const capH = Math.max(2, segH * .45), rx = Math.min(g.colW * .12, 10);
      for (let i = 0; i < N; i++) {
        const x = colX(i), cx = x + g.colW / 2, cxp = cx - g.chip / 2, ic = g.chip * .64, ix = cx - ic / 2, iy = g.chipY + (g.chip - ic) / 2;
        tracks += `<rect x="${n1(x)}" y="${n1(g.barTop)}" width="${n1(g.colW)}" height="${n1(g.barBot - g.barTop)}" rx="${n1(rx)}" fill="var(--track)"/>`;
        bars += `<rect id="bar${i}" x="${n1(x)}" y="${n1(g.barBot)}" width="${n1(g.colW)}" height="0" fill="var(--l${i})"/>`;
        caps += `<rect id="cap${i}" x="${n1(x)}" y="${n1(g.barBot)}" width="${n1(g.colW)}" height="${n1(capH)}" rx="${n1(capH / 2)}" fill="var(--l${i})" style="display:none"/>`;
        const crx = n1(g.chip * .24), icon = col => `<g transform="translate(${n1(ix)} ${n1(iy)}) scale(${(ic / 24).toFixed(4)})" style="color:${col}">${ICONS[i]}</g>`;
        chips += `<g id="chip${i}" class="chip"><rect x="${n1(cxp)}" y="${g.chipY}" width="${g.chip}" height="${g.chip}" rx="${crx}" fill="var(--chip-off)" stroke="var(--chip-line)" stroke-width="${n1(Math.max(1, g.chip * .04))}"/>` +
          icon('var(--ic-off)') + `<g clip-path="url(#cf${i})"><rect x="${n1(cxp)}" y="${g.chipY}" width="${g.chip}" height="${g.chip}" rx="${crx}" fill="var(--l${i})"/>${icon('var(--ic-on)')}</g></g>`;
      }
      o += tracks + `<g mask="url(#segM)">${bars}</g>` + caps;
      // The deck.
      const dk = g.deckTop, dx0 = Math.max(2, g.pad * .5), dx1 = w - dx0, rr = Math.min(18, g.pad * 1.2);
      o += `<path d="M${n1(dx0)},${hh + 4} V${n1(dk + rr)} Q${n1(dx0)},${dk} ${n1(dx0 + rr)},${dk} H${n1(dx1 - rr)} Q${n1(dx1)},${dk} ${n1(dx1)},${n1(dk + rr)} V${hh + 4}Z" fill="var(--deck)"/>`;
      o += `<path d="M${n1(dx0 + rr)},${dk + 1} H${n1(dx1 - rr)}" stroke="var(--deck-edge)" stroke-width="2"/>`;
      if (g.recH) {
        const ry = g.recH * .4, rxr = Math.min(w * .12, ry / .32), ycen = dk + g.recH * .55;
        [w * .22, w * .78].forEach(x => {
          o += `<ellipse cx="${n1(x)}" cy="${n1(ycen + ry * .12)}" rx="${n1(rxr * 1.1)}" ry="${n1(ry * 1.14)}" fill="var(--platter)"/>`;
          o += `<g transform="translate(${n1(x)} ${n1(ycen)}) scale(1 .32)"><g class="rec"><circle r="${n1(rxr)}" fill="var(--vinyl)"/>` +
            `<circle r="${n1(rxr * .82)}" fill="none" stroke="var(--groove)" stroke-width="${n1(Math.max(1, rxr * .04))}"/><circle r="${n1(rxr * .64)}" fill="none" stroke="var(--groove)" stroke-width="${n1(Math.max(1, rxr * .04))}"/>` +
            `<circle r="${n1(rxr * .36)}" fill="var(--rec-label)"/><rect x="${n1(rxr * .08)}" y="${n1(-rxr * .06)}" width="${n1(rxr * .22)}" height="${n1(rxr * .12)}" rx="${n1(rxr * .04)}" fill="#fff" opacity=".85"/><circle r="${n1(rxr * .05)}" fill="#ddd"/></g></g>`;
          o += `<path d="M${n1(x + rxr * 1.02)},${n1(ycen - ry * .95)} L${n1(x + rxr * .42)},${n1(ycen - ry * .05)}" stroke="var(--knob)" stroke-width="${n1(Math.max(1.5, ry * .16))}" stroke-linecap="round"/><circle cx="${n1(x + rxr * 1.02)}" cy="${n1(ycen - ry * .95)}" r="${n1(Math.max(2, ry * .2))}" fill="var(--knob-2)"/>`;
        });
        const mx0 = w * .22 + rxr * 1.45, mx1 = w * .78 - rxr * 1.45;
        if (mx1 - mx0 > g.recH * 1.4) {
          const kr = Math.max(2.5, g.recH * .1), n = Math.max(2, Math.min(6, Math.floor((mx1 - mx0) / (kr * 5))));
          for (let k = 0; k < n; k++) { const x = mx0 + (mx1 - mx0) * (k + .5) / n; o += `<circle cx="${n1(x)}" cy="${n1(dk + g.recH * .3)}" r="${n1(kr)}" fill="var(--knob-2)"/><circle cx="${n1(x)}" cy="${n1(dk + g.recH * .3 - kr * .4)}" r="${n1(kr * .3)}" fill="var(--knob)"/>`; }
          const fy = dk + g.recH * .72, fw = Math.min(mx1 - mx0, g.recH * 3);
          o += `<rect x="${n1(g.cx - fw / 2)}" y="${n1(fy - 1.5)}" width="${n1(fw)}" height="3" rx="1.5" fill="var(--vinyl)"/><rect x="${n1(g.cx - g.recH * .14)}" y="${n1(fy - g.recH * .13)}" width="${n1(g.recH * .28)}" height="${n1(g.recH * .26)}" rx="2" fill="var(--knob)"/>`;
        }
      }
      // Light dots from the ball, spread evenly over the window as they turn. In front of everything but the icons and the ball.
      const r = C.rng(9), r0 = R * 1.25, maxR = Math.hypot(Math.max(g.cx, w - g.cx), Math.max(g.yFinal, hh - g.yFinal));
      let dots = '';
      for (let i = 0; i < 72; i++) {
        const a = r() * Math.PI * 2, rr2 = Math.sqrt(r0 * r0 + r() * (maxR * maxR - r0 * r0)), sz = Math.max(2.5, R * (.05 + r() * .07));
        dots += `<circle cx="${n1(Math.cos(a) * rr2)}" cy="${n1(Math.sin(a) * rr2)}" r="${n1(sz)}" fill="${i % 5 === 4 ? '#fff' : `var(--l${i % 7})`}" opacity="${(.55 + r() * .4).toFixed(2)}"/>`;
      }
      o += `<g class="fxv" transform="translate(${n1(g.cx)} ${n1(g.yFinal)})"><g id="dotsIn">${dots}</g></g>`;
      o += chips;
      // The ball on its string.
      const sw = Math.max(1, R * .03), zw = Math.max(1.5, R * .055);
      const zp = (x, y, sz, k) => `<path class="zz z${k}" d="M${n1(x - sz)},${n1(y - sz)} h${n1(2 * sz)} l${n1(-2 * sz)},${n1(2 * sz)} h${n1(2 * sz)}" stroke="var(--zz)" stroke-width="${n1(zw)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<g id="ballG"><g id="sway" class="sway">
        <line id="str" x1="0" y1="${n1(-R)}" x2="0" y2="${n1(-g.y0 - 6)}" stroke="var(--string)" stroke-width="${n1(Math.max(1.5, R * .035))}"/>
        <g id="ballBody">
          <rect x="${n1(-R * .14)}" y="${n1(-R * 1.08)}" width="${n1(R * .28)}" height="${n1(R * .15)}" rx="${n1(R * .04)}" fill="var(--cap)"/>
          <g clip-path="url(#ballClip)"><circle r="${R}" fill="var(--grout)"/><g id="facets" style="--fw:${n1(-2 * R)}px">${facetsSvg(R)}</g><circle r="${R}" fill="url(#ballShade)"/>
            <ellipse cx="${n1(-R * .4)}" cy="${n1(-R * .45)}" rx="${n1(R * .22)}" ry="${n1(R * .13)}" transform="rotate(-32 ${n1(-R * .4)} ${n1(-R * .45)})" fill="#fff" opacity=".6"/></g>
          <circle r="${n1(R - sw / 2)}" fill="none" stroke="var(--ball-rim)" stroke-width="${n1(sw)}"/>
          ${star(-R * .55, -R * .62, R * .2, 'spark') + star(R * .62, -R * .38, R * .14, 'spark s2') + star(R * .45, R * .66, R * .12, 'spark s3')}
          ${faceSvg(R)}
          <g id="shades">${shadesSvg(R)}</g>
        </g></g>
        <g class="face f-sleep">${zp(R * 1.08, R * .3, R * .09, 1) + zp(R * 1.34, R * .04, R * .12, 2) + zp(R * 1.64, -R * .26, R * .15, 3)}</g>
      </g>`;
      o += `<rect id="flash" width="${w}" height="${hh}" fill="var(--flash)" opacity="0" pointer-events="none"/>`;
      svg.innerHTML = o;
      E = { ballG: $('ballG'), str: $('str'), body: $('ballBody'), shades: $('shades'), flash: $('flash'), cones: [$('cone0'), $('cone1')].filter(Boolean),
        bars: [], caps: [], chips: [], cfr: [], recs: [...svg.querySelectorAll('.rec')] };
      for (let i = 0; i < N; i++) { E.bars.push($('bar' + i)); E.caps.push($('cap' + i)); E.chips.push($('chip' + i)); E.cfr.push($('cfr' + i)); }
      E.chips.forEach(c => { c.style.transformBox = 'fill-box'; c.style.transformOrigin = '50% 50%'; });
      // Labels under the chips, when the columns are wide enough to read them.
      labelBox.innerHTML = '';
      E.labels = [];
      if (g.labelH) for (let i = 0; i < N; i++) {
        const el = document.createElement('div'), lw = g.colW + g.colGap * .9;
        el.className = 'lname';
        Object.assign(el.style, { left: n1(colX(i) + g.colW / 2 - lw / 2) + 'px', top: n1(g.chipY + g.chip + g.pad * .3) + 'px', width: n1(lw) + 'px', height: g.labelH + 'px' });
        labelBox.appendChild(el); E.labels.push(el);
      }
    }

    // ---- Drawing the state ----
    function placeBall() {
      const y = ballBase + bob;
      E.ballG.setAttribute('transform', `translate(${n1(G.cx)} ${n1(y)})`);
      E.str.setAttribute('y2', n1(-y - 6));
    }
    function drawChips() {
      for (let i = 0; i < N; i++) {
        const v = levels[i], r = E.cfr[i];
        r.setAttribute('y', n1(G.chipY + G.chip * (1 - v))); r.setAttribute('height', n1(G.chip * v));
        if (E.labels[i]) E.labels[i].classList.toggle('on', v > 0);
      }
    }
    function drawBars() {
      const H = G.barBot - G.barTop, capH = parseFloat(E.caps[0].getAttribute('height'));
      for (let i = 0; i < N; i++) {
        const hh = Math.max(0, Math.min(1, cur[i]) * H), pk = Math.min(1, peak[i]) * H;
        E.bars[i].setAttribute('y', n1(G.barBot - hh)); E.bars[i].setAttribute('height', n1(hh));
        const show = levels[i] > 0 && pk > 1;
        E.caps[i].style.display = show ? '' : 'none';
        if (show) E.caps[i].setAttribute('y', n1(Math.max(G.barTop - capH, G.barBot - pk - capH - G.per * .2)));
      }
    }
    function syncText() {
      // During the countdown the screen still shows the step before the goal.
      const g = G, counting = phase === 'count', atGoal = S.count === S.goal && !counting;
      // The deck's screen sits between the window's buttons.
      let L = g.gap + g.btn + g.gap * .8, Rr = g.w - L;
      if (atGoal) Rr = Math.min(Rr, g.w - (g.gap + C.againWidth() + g.gap * .8));
      let lw = Math.min(g.rowH * 5.6, 2 * Math.min(g.w / 2 - L, Rr - g.w / 2)), lx = g.w / 2 - lw / 2;
      const tight = lw < g.rowH * 2.6;
      // When room is short, the screen takes all the room between the buttons.
      if (tight) { L -= g.gap * .4; Rr += g.gap * .4; lx = L; lw = Rr - L; }
      lcd.classList.toggle('tight', tight);
      Object.assign(lcd.style, { left: n1(lx) + 'px', top: g.rowY + 'px', width: n1(Math.max(24, lw)) + 'px', height: g.rowH + 'px', borderRadius: Math.round(g.rowH * .2) + 'px' });
      lcd.textContent = atGoal ? t('theDrop.dance') : t('of', { n: counting ? S.count - 1 : S.count, goal: S.goal });
      lcd.classList.toggle('dance', atGoal);
      C.fit(lcd, g.rowH * .6, 9);
      // The layer names share one size.
      if (E.labels.length) {
        let fs = 99;
        E.labels.forEach((el, i) => { el.textContent = t('theDrop.layer.' + LAYERS[i]); fs = Math.min(fs, C.fit(el, g.labelH * .9, 9)); });
        E.labels.forEach(el => { el.style.fontSize = fs + 'px'; });
      }
      syncBubble();
    }
    function syncBubble(pop) {
      const g = G, show = S.count > 0 && S.count === S.goal - 1 && phase !== 'count';
      if (!show) { bubble.hidden = true; return; }
      let fs = clamp(g.R * .4, 11, 44);
      bubble.style.fontSize = n1(fs) + 'px';
      bubbleTxt.textContent = t('theDrop.ready');
      bubble.hidden = false;
      // Shrink it to the room beside the ball.
      const room = g.w / 2 - g.R * 1.1 - 8;
      let bw = bubble.offsetWidth;
      for (let i = 0; i < 6 && fs > 11 && bw + fs * .35 > room; i++) { fs = Math.max(11, fs * room / (bw + fs * .35) - .5); bubble.style.fontSize = n1(fs) + 'px'; bw = bubble.offsetWidth; }
      const bh = bubble.offsetHeight, y = clamp(g.y1 - bh * .2, 2, g.h - bh - 2);
      const xr = g.cx + g.R * 1.1 + fs * .35, xl = g.cx - g.R * 1.1 - fs * .35 - bw;
      const okR = xr + bw <= g.w - 4, okL = xl >= 4;
      if (!okR && !okL) { bubble.hidden = true; return; }
      bubble.className = okR ? 'r' : 'l';
      Object.assign(bubble.style, { left: n1(okR ? xr : xl) + 'px', top: n1(y) + 'px' });
      if (pop && !S.rm) { void bubble.offsetWidth; bubble.classList.add('show'); }
    }
    // Redraw everything for the count, without stopping the music.
    function refresh() {
      if (ballTween) { ballTween.cancel(); ballTween = null; }
      levels = lvl(S.count);
      const counting = phase === 'count';
      if (!counting) setPhase(S.count === S.goal ? (TP.on && TP.full ? 'party' : 'after') : 'rest');
      setFace(counting ? 'ready' : faceFor());
      ballBase = ballYAt(counting ? S.count - 1 : S.count); bob = 0; placeBall();
      if (counting) sizeBig();
      drawChips();
      if (!TP.on) for (let i = 0; i < N; i++) { cur[i] = levels[i] * restAt(); peak[i] = cur[i]; }
      drawBars();
      syncText();
      loop();
    }
    function cancelCount() {
      if (phase === 'count') setPhase('rest');
      big.hidden = true;
      if (cdBus) { fadeBus(cdBus, false); cdBus = null; }
    }
    function drawStatic() { cancelCount(); tpStop(true); refresh(); }
    function sizeBig() { Object.assign(big.style, { top: '0px', height: G.deckTop + 'px', fontSize: n1(Math.min(G.deckTop * .5, G.w * .34)) + 'px' }); }

    // ---- Motion: the lights follow the beat ----
    let raf = 0, lastT = 0;
    function loop() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      const dt = Math.min(64, now - (lastT || now));
      lastT = now;
      const playing = TP.on && now >= TP.t0, pos = playing ? (now - TP.t0) / TP.stepMs : 0;
      let more = TP.on;
      const rest = restAt();
      for (let i = 0; i < N; i++) {
        const L = levels[i];
        let tg = L * rest;
        if (S.rm) { cur[i] = tg; peak[i] = tg; continue; }
        if (playing && L > 0) tg = L * (.14 + .86 * env(i, pos));
        const b = Math.exp(-(now - burstT[i]) / 360);
        if (b > .01 && L > 0) { tg = Math.max(tg, b * Math.max(L, .6)); more = true; }
        cur[i] = tg >= cur[i] ? tg : cur[i] + (tg - cur[i]) * Math.min(1, dt / 70);
        peak[i] = Math.max(cur[i], peak[i] - dt * .0006);
        if (Math.abs(cur[i] - tg) > .002 || peak[i] - cur[i] > .002) more = true;
      }
      drawBars();
      const kick = playing && levels[0] > 0 && !S.rm ? env(0, pos) * levels[0] : 0;
      bob = -kick * G.R * .07;
      placeBall();
      E.cones.forEach(c => c.setAttribute('transform', `translate(${c.dataset.x} ${c.dataset.y}) scale(${(1 + kick * .08).toFixed(3)})`));
      lcd.style.setProperty('--pulse', kick.toFixed(3));
      if (more && !S.rm) loop();
    }
    function moveBall(to, dur, e) {
      if (ballTween) ballTween.cancel();
      const from = ballBase;
      if (S.rm || dur <= 0) { ballBase = to; placeBall(); ballTween = null; return Promise.resolve(); }
      ballTween = C.tween(dur, k => { ballBase = from + (to - from) * k; placeBall(); }, e || C.ease.out);
      return ballTween;
    }
    const pop = (el, k, ms) => { if (!S.rm && el) el.animate([{ transform: 'scale(1)' }, { transform: `scale(${k})` }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-out' }); };

    // ---- Steps ----
    function stepTo(o) {
      cancelCount();
      const before = levels;
      levels = lvl(S.count);
      setPhase('rest'); setFace(faceFor());
      drawChips(); syncText();
      moveBall(ballYAt(S.count), 520, o.dir > 0 ? C.ease.back : C.ease.out);
      if (o.dir > 0) {
        const now = performance.now();
        let top = -1;
        levels.forEach((v, i) => { if (v > before[i]) { burstT[i] = now; top = i; pop(E.chips[i], 1.3, 420); const lb = E.labels[i]; if (lb && !S.rm) { lb.classList.remove('pop'); void lb.offsetWidth; lb.classList.add('pop'); } } });
        if (S.count === S.goal - 1) syncBubble(true);
        if (C.opt('beat')) tpStart(2, false);
        else if (top >= 0) PLAY[top](EV.ev[top][0], 0, 1, null);
      } else {
        scratch();
        if (!S.rm) E.recs.forEach(r => { r.classList.remove('rev'); void r.getBoundingClientRect(); r.classList.add('rev'); setTimeout(() => r.classList.remove('rev'), 470); });
        if (S.count === 0) tpStop(true);
      }
      C.busy(S.rm ? 60 : 560);
      loop();
    }
    // The goal: 3, 2, 1, a beat of silence, and the ball drops.
    async function drop() {
      const g = C.gen();
      cancelCount(); tpStop(true);
      levels = lvl(S.count); drawChips();
      bubble.hidden = true;
      if (S.rm) {
        crash(0, null); boom(0, null); tpStart(8, true);
        refresh();
        C.showAgain(0); C.busy(150);
        return;
      }
      const beat = 60000 / STY().bpm;
      setPhase('count');
      C.busy(beat * 4 + 1300);
      cdBus = newBus();
      roll(cdBus); riser(0, beat * 3 / 1000, cdBus);
      sizeBig();
      for (let k = 3; k >= 1; k--) {
        big.hidden = false; big.textContent = String(k);
        big.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, easing: 'ease-out' });
        E.body.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${-3 - (3 - k) * 2}deg)` }, { transform: `rotate(${3 + (3 - k) * 2}deg)` }, { transform: 'rotate(0)' }], { duration: 260 });
        const now = performance.now();
        for (let i = 0; i < N; i++) burstT[i] = now;
        loop();
        await sleep(beat);
        if (g !== C.gen()) return;
      }
      big.hidden = true;
      // Up a little, then down.
      const from = ballBase;
      await moveBall(from - G.R * .22, beat * .3, C.ease.out);
      if (g !== C.gen()) return;
      await moveBall(G.yFinal, beat * .7, k => k * k * k);
      if (g !== C.gen()) return;
      cdBus = null;
      // Boom.
      setPhase('party'); setFace('party');
      crash(0, null); boom(0, null);
      tpStart(8, true);
      syncText();
      E.flash.animate([{ opacity: .65 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
      E.body.animate([{ transform: 'scale(1.14, .84)' }, { transform: 'scale(.94, 1.07)', offset: .45 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      E.shades.animate([{ transform: `translateY(${n1(-G.R * 1.7)}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .65 }, { transform: `translateY(${n1(-G.R * .1)}px)`, offset: .82 }, { transform: 'none' }],
        { duration: 560, delay: 260, easing: 'ease-in', fill: 'backwards' });
      ballTween = C.tween(700, (e, k) => { ballBase = G.yFinal + Math.sin(k * Math.PI * 3) * (1 - k) * G.R * .16; placeBall(); }, C.ease.lin);
      const now = performance.now();
      for (let i = 0; i < N; i++) burstT[i] = now;
      loop();
      C.showAgain(1100);
    }
    function undrop() {
      cancelCount();
      const was = phase;
      tpStop(true);
      if (was === 'party' || was === 'after') tapeStop(); else scratch();
      levels = lvl(S.count);
      setPhase('rest'); setFace(faceFor());
      drawChips(); syncText();
      moveBall(ballYAt(S.count), 560, C.ease.inOut);
      C.busy(S.rm ? 60 : 620);
      loop();
    }
    function setStyle(v) {
      if (!STYLES[v]) return;
      style = v; makeEvents();
      win.style.setProperty('--rec-label', STY().label);
    }

    return {
      round() { setStyle(KEYS[(KEYS.indexOf(C.opt('style')) + C.round()) % KEYS.length]); },   // (each New beat is the next style)
      layout(w, hh) {
        G = geometry(w, hh);
        win.style.setProperty('--btn-bottom', n1(G.pad + (G.rowH - G.btn) / 2) + 'px');
        build();
        refresh();
      },
      render(o) {
        if (o.reason === 'again') {
          cancelCount(); tpStop(true);
          levels = lvl(0);
          setPhase('rest'); setFace('sleep');
          drawChips(); syncText();
          if (!S.rm) { zip(); C.busy(700); }
          moveBall(ballYAt(0), 650, C.ease.inOut);
          loop();
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { drop(); return; }
        if (o.dir < 0 && o.from === S.goal) { undrop(); return; }
        stepTo(o);
      },
      // A tap at the goal: an air horn while it plays, or the whole drop again.
      bump(dir) {
        if (dir < 0 || S.count !== S.goal || phase === 'count') return;
        if (TP.on && TP.full) { airhorn(); pop(E.body, 1.12, 380); return; }
        setPhase('party'); crash(0, null); tpStart(8, true);
        const now = performance.now();
        for (let i = 0; i < N; i++) burstT[i] = now;
        pop(E.body, 1.12, 380);
        loop();
      },
      theme() { /* colors follow the theme by themselves */ },
      motion() { refresh(); },
      // Sound off goes quiet at once. The bars keep moving with the beat.
      sound(on) {
        if (on) { if (TP.on && !TP.bus) TP.bus = newBus(); return; }
        if (cdBus) { fadeBus(cdBus, false); cdBus = null; }
        if (TP.bus) { fadeBus(TP.bus, false); TP.bus = null; }
      },
      state() {
        return { style, phase, face: win.dataset.face, levels: levels.slice(), on: levels.filter(v => v > 0).length, playing: TP.on, full: TP.full,
          ballY: Math.round(ballBase), y0: Math.round(G.y0), y1: Math.round(G.y1), yFinal: Math.round(G.yFinal), R: G.R, lcd: lcd.textContent, bubble: bubble.hidden ? '' : bubbleTxt.textContent };
      }
    };
  }
});
