// The Player on two devices at once (Live sync): what one device does to a video, a PDF, or a file shows on the other.
// It goes through Board21.live, from this window to the same one there. Nothing here is saved.
//
// One clock for both: want is what the two agreed on, { p: playing, t: seconds, r: speed, at }. A person's play, pause,
// or seek here changes it (led) and sends it. The device that led last also says every 2 seconds where it is, and the
// other one catches up when it's off. A change this page made itself, to follow, is never sent back (hold).
//
// What crosses, each { k, … }:
//   m: { id, p, t, r, beat }   a video: what it does now. id: which video, so a slow change of video mixes nothing up
//   hi: { id, led }            this window just got its video ready, or the other device just came: where are you?
//   s: { id }                  the sound is on here, said every 2 seconds. The other device is quiet only while it hears this
//   z: { id, n, z, x, y, end } a PDF: its page, its zoom, and the point of the page in the middle of the window
//   has: { key }               a file this device has now, for a window there that waits for it
(function () {
  'use strict';
  const BEAT = 2000, OFF = 0.5, WAIT_PLAY = 5000, WAIT_STOP = 1500, STUCK = 2200, JUMP = 1.1, NUDGE = 0.07;
  const now = () => performance.now() / 1000, num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

  // ---- The players. Each says what it does with say({ p, t, r, dur, ready, key? }), as often as it hears. key: another
  // video plays in the same player now. It takes play, pause, seek(s), rate(r), and mute(on), and goes with stop().

  // YouTube's player, by the messages its own script uses (www-widgetapi.js, read December 2026), so no script of theirs
  // loads here. It answers once it hears "listening", and then tells where it is about 4 times a second.
  function youtube(frame, host, say) {
    const info = {};
    let heard = false, first = '', playing = false;
    const post = m => { try { frame.contentWindow.postMessage(JSON.stringify(Object.assign({ id: 1, channel: 'widget' }, m)), host); } catch (e) { /* gone */ } };
    const cmd = (func, ...args) => post({ event: 'command', func, args });
    const ask = setInterval(() => { if (heard) clearInterval(ask); else post({ event: 'listening' }); }, 250);
    const hear = e => {
      if (e.source !== frame.contentWindow || e.origin !== host || typeof e.data !== 'string') return;
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (!m || typeof m !== 'object') return;
      heard = true;
      if (m.event === 'readyToListen') { post({ event: 'listening' }); return; }
      if (!/^(initialDelivery|infoDelivery)$/.test(m.event) || !m.info || typeof m.info !== 'object') return;
      Object.assign(info, m.info);
      const st = info.playerState, id = info.videoData && info.videoData.video_id;
      if (id && !first) first = id;
      if (st !== 3) playing = st === 1;   // (3: it's loading, on its way to what it was doing)
      const age = playing && st === 1 && num(info.currentTimeLastUpdated_) > 0 ? Math.min(1, Math.max(0, Date.now() / 1000 - info.currentTimeLastUpdated_)) : 0;
      say({ ready: true, p: playing, t: num(info.currentTime) + age * num(info.playbackRate, 1), r: num(info.playbackRate, 1), dur: num(info.duration), loading: st === 3, key: id && id !== first ? id : '' });
    };
    window.addEventListener('message', hear);
    return { play: () => cmd('playVideo'), pause: () => cmd('pauseVideo'), seek: t => cmd('seekTo', t, true), rate: r => cmd('setPlaybackRate', r), mute: on => cmd(on ? 'mute' : 'unMute'),
      load: (id, t) => cmd('loadVideoById', id, t), stop() { clearInterval(ask); window.removeEventListener('message', hear); } };
  }

  // Vimeo's, by the messages of its player.js (read December 2026).
  function vimeo(frame, say) {
    const HOST = 'https://player.vimeo.com', st = { p: false, t: 0, r: 1, dur: 0, at: now() };
    let ready = false;
    const post = (method, value) => { try { frame.contentWindow.postMessage(value === undefined ? { method } : { method, value }, HOST); } catch (e) { /* gone */ } };
    const ask = setInterval(() => { if (ready) clearInterval(ask); else post('ping'); }, 300);
    const tell = () => say({ ready: true, p: st.p, t: st.t, r: st.r, dur: st.dur });
    const hear = e => {
      if (e.source !== frame.contentWindow || e.origin !== HOST) return;
      let m = e.data;
      if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } }
      if (!m || typeof m !== 'object') return;
      if (!ready && (m.event === 'ready' || m.method === 'ping')) {
        ready = true;
        for (const v of ['play', 'pause', 'ended', 'seeked', 'timeupdate', 'playbackratechange']) post('addEventListener', v);
        tell(); return;
      }
      if (!ready || typeof m.event !== 'string') return;
      const d = m.data && typeof m.data === 'object' ? m.data : {};
      if (typeof d.seconds === 'number') st.t = d.seconds;
      if (typeof d.duration === 'number') st.dur = d.duration;
      if (m.event === 'play') st.p = true; else if (m.event === 'pause' || m.event === 'ended') st.p = false;
      else if (m.event === 'playbackratechange') st.r = num(d.playbackRate, 1);
      else if (m.event !== 'timeupdate' && m.event !== 'seeked') return;
      tell();
    };
    window.addEventListener('message', hear);
    return { play: () => post('play'), pause: () => post('pause'), seek: t => { post('setCurrentTime', t); }, rate: r => post('setPlaybackRate', r), mute: on => post('setMuted', on),
      stop() { clearInterval(ask); window.removeEventListener('message', hear); } };
  }

  // A video file, in this page's own <video>. mute: the Player's, since its sound button shows it.
  function file(el, mute, say) {
    const tell = () => { if (el.getAttribute('src') && el.readyState > 0) say({ ready: true, p: !el.paused && !el.ended, t: el.currentTime, r: near ? 1 : el.playbackRate, dur: num(el.duration), loading: el.seeking }); };
    const evs = ['play', 'playing', 'pause', 'seeking', 'seeked', 'timeupdate', 'ratechange', 'ended', 'loadedmetadata'];
    let near = 0;   // (a little faster or slower for a moment, to close a small gap with no jump)
    for (const v of evs) el.addEventListener(v, tell);
    tell();
    return { play: () => { const p = el.play(); if (p && p.catch) p.catch(() => {}); }, pause: () => el.pause(), seek: t => { try { el.currentTime = t; } catch (e) { /* not yet */ } },
      rate: r => { el.playbackRate = r; }, mute,
      nudge(off) { near = off ? 1 : 0; el.playbackRate = off ? 1 - Math.sign(off) * 0.06 : 1; },
      stop() { for (const v of evs) el.removeEventListener(v, tell); if (near) el.playbackRate = 1; } };
  }

  // ---- What the two agree on.
  // W: { id(): the video's id, changed(key): another video plays in the same player }
  self.B21PlayerLive = function (W) {
    const L = window.Board21 && Board21.live;
    if (!L) return { video() {}, off() {}, pdf() {}, on: false, file() {}, has() {} };
    let A = null, id = '', here = null, hereAt = 0, want = null, hold = null, led = false, beatT = 0, lead = 0, muted = false, stuck = false, noSound = false, blockedOnce = false, heardAt = -1e9, slack = OFF, stuckT = 0, extra = '', nudging = false, base = null, baseAt = 0;
    const at = w => (w.p ? w.t + (now() - w.at) * w.r : w.t);
    const send = (m, fast) => { if (L.on) L.send(m, fast ? { fast: true } : undefined); };
    const say = beat => { want = { p: here.p, t: here.t, r: here.r, at: now() }; send(Object.assign({ k: 'm', id, p: here.p, t: Math.round(here.t * 1000) / 1000, r: here.r }, extra ? { key: extra } : {}, beat ? { beat: 1 } : {})); };

    // Which of the two has the sound (Board21.live.quiet). The other one goes quiet only while it hears that the sound is on
    // there, so a class is never left with none: a browser may play no sound until someone taps the screen, and the other
    // device may be on another page.
    function sound() {
      if (!A) return;
      const quiet = L.on && (noSound || (L.quiet(led) && now() - heardAt < 5));
      if (quiet !== muted) { muted = quiet; A.mute(quiet); }
    }
    const sounds = () => { if (A && here && here.p && L.on && !noSound && !L.quiet(led)) send({ k: 's', id }); };
    const touched = () => { try { return window.top.navigator.userActivation.hasBeenActive; } catch (e) { return true; } };
    function beats() {
      clearInterval(beatT);
      beatT = setInterval(() => { if (!A || !here || !L.on) return; sound(); sounds(); if (led && here.p && !here.loading) say(true); }, BEAT);
    }

    // The player here says where it is. Is that a person, or this page's own doing?
    function heard(s) {
      const before = base, was = baseAt;
      here = s; hereAt = now();
      if (!s.loading || !base) { base = s; baseAt = hereAt; }   // (what it's measured against: where it was before it began to load)
      if (s.key !== undefined && s.key !== extra) { extra = s.key || ''; if (L.on && !hold) { led = true; say(); } return; }
      if (!before) { sound(); if (L.on) send({ k: 'hi', id, led: false, t: s.t, p: s.p }); want = want || { p: s.p, t: s.t, r: s.r, at: now() }; return; }
      if (hold) {
        const there = s.p === hold.p && (hold.t === null || Math.abs(s.t - at(want)) < 1.5) && !s.loading;
        if (there && performance.now() >= hold.least) { const sent = hold.t !== null, far = !sent && !s.p && Math.abs(s.t - at(want)) > 1; hold = null; clearTimeout(stuckT); if (sent) settle(); sounds(); if (!far) return; }   // (far: someone jumped meanwhile)
        if (hold && performance.now() < hold.until) { if (!hold.p && s.p && !s.loading && performance.now() - hold.again > 400) { hold.again = performance.now(); A.pause(); } return; }   // (YouTube plays a video that never started, once it's sent to a time)
        hold = null;
      }
      if (!L.on) { want = { p: s.p, t: s.t, r: s.r, at: now() }; return; }
      // Its end, or its start again after the end: both devices get there by themselves.
      const over = before.p && s.dur > 0 && before.t >= s.dur - 1.2;
      if (over && (!s.p || s.t < 1.5)) { const p = want && want.p; want = { p: s.p, t: s.t, r: s.r, at: now() }; if (led && p !== s.p) say(); return; }
      const should = before.p ? before.t + (hereAt - was) * before.r : before.t, jump = s.t - should;
      const seeked = !s.loading && (before.p && s.p ? jump > JUMP || jump < -JUMP - (hereAt - was) : Math.abs(jump) > 0.25);
      if (s.p !== before.p || seeked || Math.abs(s.r - before.r) > 0.01) {
        // (Its sound was blocked, and someone here tapped play: it joins the other device, and doesn't start it over.)
        if (stuck && s.p && want && want.p) { stuck = false; noSound = false; sound(); go({ p: true, t: at(want), r: want.r }); return; }
        led = true; noSound = false; slack = OFF; sound(); say(); sounds();
      }
    }
    // Followed to where the other one is: how far off it landed is what the next jump makes up for.
    function settle() { if (want && want.p && here) { const off = here.t - at(want); if (Math.abs(off) < 3) lead = Math.max(0, Math.min(1.5, lead - off * 0.7)); } }

    // Do as the other device does.
    function go(m) {
      const p = !!m.p, r = num(m.r, 1) || 1, t = Math.max(0, num(m.t));
      want = { p, t, r, at: now() };
      if (!A || !here) return;
      const off = here.t - t;
      const seek = Math.abs(off) > (p ? (m.beat ? slack : OFF) : 0.04) || !here.ready;
      const t0 = performance.now(), turned = Math.abs(r - here.r) > 0.01;
      sound();
      if (!seek && p === here.p && !turned) { hold = null; clearTimeout(stuckT); return; }   // (there already)
      hold = { p, t: seek ? t : null, until: t0 + (p ? WAIT_PLAY : WAIT_STOP), least: t0, again: t0 };
      if (nudging && A.nudge) { nudging = false; A.nudge(0); }
      if (turned) A.rate(r);
      if (p) {
        if (seek) A.seek(t + (here.p ? lead : 0));
        if (!here.p) A.play();
        clearTimeout(stuckT);
        stuckT = setTimeout(() => blocked(1), STUCK);
      } else { if (here.p) A.pause(); if (seek) A.seek(t); }
    }
    // It won't play: a browser plays sound by itself only once someone has touched the page. So it plays without, and
    // the other device has the sound.
    function blocked(n) {
      if (!A || !want || !want.p || (here && here.p && !here.loading)) return;
      if (here && here.loading) { stuckT = setTimeout(() => blocked(n), 1000); return; }   // (slow, not blocked)
      if (n > 1) { stuck = true; return; }
      noSound = blockedOnce = true; sound();
      hold = { p: true, t: null, until: performance.now() + WAIT_PLAY, least: 0 };
      A.play();
      stuckT = setTimeout(() => blocked(2), STUCK);
    }
    // Every 2 seconds, from the one that led: only a real gap is closed.
    function beat(m) {
      if (led || !here) return;
      if (stuck) want = { p: !!m.p, t: num(m.t), r: num(m.r, 1), at: now() };
      if (!!m.p !== here.p && !hold && !here.loading) { if (!stuck || !m.p) go(m); return; }
      want = { p: !!m.p, t: num(m.t), r: num(m.r, 1), at: now() };
      if (hold || !here.p || here.loading) return;
      const t = here.t + (now() - hereAt) * here.r, off = t - want.t;
      if (Math.abs(off) > slack) { slack = Math.min(6, slack * 1.7); if (nudging && A.nudge) { nudging = false; A.nudge(0); } go(m); }
      else if (A.nudge) { const on = Math.abs(off) > NUDGE; if (on || nudging) { nudging = on; A.nudge(on ? off : 0); } }
    }

    Board21.on('twin', m => {
      if (!m || typeof m !== 'object') return;
      if (m.k === 'z') { if (W.zoomed) W.zoomed(m); return; }
      if (m.k === 'z?') { if (W.zoom) W.zoom(); return; }
      if (m.k === 'again') { if (W.again) W.again(String(m.of || '')); return; }
      if (m.k === 'has') { if (W.has) W.has(String(m.key || '')); return; }
      if (!A || m.id !== id) return;
      if (m.k === 'm') {
        if (m.key && A.load && m.key !== extra) { extra = m.key; led = false; hold = { p: !!m.p, t: null, until: performance.now() + WAIT_PLAY, least: performance.now() + 800 }; A.load(m.key, num(m.t)); want = { p: !!m.p, t: num(m.t), r: 1, at: now() }; sound(); return; }
        if (m.beat) { beat(m); return; }
        led = false; stuck = false; slack = OFF; noSound = blockedOnce && !touched();
        go(m);
      } else if (m.k === 'hi') {
        // It has nothing yet, or less to say than this one: it gets what plays here.
        if (here && (here.p || here.t > 0.5) && (led || (!m.led && !m.p && num(m.t) < 0.5) || (!m.led && L.lead))) { led = true; sound(); say(); }
      } else if (m.k === 's') { heardAt = now(); sound(); }
    });
    // Another device is here now, or none is any more: then this one has its own sound again.
    Board21.on('live', on => {
      if (!on) { led = false; noSound = stuck = false; heardAt = -1e9; hold = null; clearTimeout(stuckT); if (nudging && A && A.nudge) { nudging = false; A.nudge(0); } sound(); return; }
      if (A && here) { sound(); send({ k: 'hi', id, led, t: here.t, p: here.p }); }
      if (W.began) W.began();
    });

    function off() { clearInterval(beatT); clearTimeout(stuckT); if (A) { if (muted) A.mute(false); A.stop(); } A = null; here = base = want = hold = null; led = false; muted = stuck = noSound = nudging = false; heardAt = -1e9; slack = OFF; lead = 0; extra = ''; id = ''; }
    return {
      get on() { return L.on; },
      // A video shows: make(say) starts its player's side.
      video(which, make) { off(); id = which; A = make(heard); beats(); },
      off, youtube, vimeo, file,
      send,
      askFile(key) { if (L.on) L.file(key); return L.on; }
    };
  };
})();
