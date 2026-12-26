// A website on two devices at once (Live sync), for the windows that show one: Mini Browser, and the Player with a Google
// file. With the 21Board Helper on both devices, what a person does in the website on one is done in the same one on the
// other (helper/sites/follow.js). This passes it on, from the Helper here to the window there, and to the Helper there.
// W: { shows(): a website is showing, out(m, way): what someone did here, before it goes: true to keep it here, and
//      into(m, way): what someone did there, before it's done: true when the window did it itself }
// m is one thing done, { k, … }. way: the frame it was in: [] the website, else the way to a frame inside it.
(function () {
  'use strict';
  self.B21SiteLive = function (W) {
    const L = self.Board21 && Board21.live;
    let here = false, told = null;
    const say = m => { if (location.origin !== 'null') window.postMessage(Object.assign({ b21helper: 1, to: 'helper' }, m), location.origin); };   // (null: the widget dev window)
    // Where the sound is, in a word: this device, the other one, or whichever started it (Board21.live.quiet).
    const sound = () => (!L.quiet(false) ? 'here' : L.quiet(true) ? 'there' : 'starter');
    function state() {
      const on = here && !!L && L.on && W.shows(), now = on ? sound() : '';
      if (now === told) return;
      told = now;
      say({ op: 'follow', on, sound: now });
    }
    window.addEventListener('message', e => {
      const m = e.data;
      if (e.source !== window || e.origin !== location.origin || !m || typeof m !== 'object' || m.b21helper !== 1 || m.to !== 'page') return;
      if (m.op === 'here') { here = true; told = null; state(); }
      else if (m.op === 'off') { here = false; told = null; }
      else if (m.op === 'act' && here && L && L.on && Array.isArray(m.f) && m.m && typeof m.m === 'object' && !W.out(m.m, m.f)) L.send({ k: 'site', f: m.f, m: m.m }, m.fast ? { fast: true } : undefined);
    });
    if (L) {
      Board21.on('live', () => { told = null; state(); });
      Board21.on('twin', m => {
        if (!m || m.k !== 'site' || !Array.isArray(m.f) || !m.m || typeof m.m !== 'object') return;
        if (!W.into(m.m, m.f) && here && told) say({ op: 'act', f: m.f, m: m.m });
      });
    }
    say({ op: 'hello' });
    return { get here() { return here; }, get on() { return !!L && L.on; }, state, send: (m, fast) => { if (L && L.on) L.send(m, fast ? { fast: true } : undefined); } };
  };
})();
