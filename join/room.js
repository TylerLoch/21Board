/*
 * 21Board rooms: a page's link to its teacher's board, through 21Cast. docs/JOIN.md has the details.
 *
 * Room21.member() joins a room by its code and keeps the page in it: it answers the server's checks, notices a dead
 * link by itself, comes back after a drop, and sends again what the server doesn't have. Every answer is sealed to the
 * board's key, so the server passes answers it can't read. Nothing here is kept on a server's disk.
 */
(function (root) {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const EC = { name: 'ECDH', namedCurve: 'P-256' };
  const b64u = bytes => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = text => {
    if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('not base64url');
    return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  };

  // ---- Sealing ----

  const keyPair = async () => {
    const pair = await crypto.subtle.generateKey(EC, false, ['deriveBits']);
    return { pair, pub: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)) };
  };
  // What a join link carries after #k=, so a page can tell its teacher's board from any other
  const fingerprint = async B => b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', unb64u(B))).subarray(0, 16));
  // The key a page and its board share: B is the board's public key, S the page's
  const sharedKey = async (mine, theirs, code, B, S) => {
    const other = await crypto.subtle.importKey('raw', unb64u(theirs), EC, false, []);
    const z = await crypto.subtle.deriveBits({ name: 'ECDH', public: other }, mine, 256);
    const hkdf = await crypto.subtle.importKey('raw', z, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(code), info: enc.encode(`21board-room/1|${B}|${S}`) },
      hkdf, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  const bound = (code, memberId, activity, v) => enc.encode(`${code}|${memberId}|${activity}|${v}`);
  // A page seals one answer for its board, bound to this room, member, activity, and version
  const seal = async (me, B, code, memberId, activity, v, plain) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await sharedKey(me.pair.privateKey, B, code, B, me.pub);
    const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bound(code, memberId, activity, v) }, key, enc.encode(JSON.stringify(plain)));
    return JSON.stringify({ s: me.pub, iv: b64u(iv), box: b64u(box) });
  };
  // A board opens it. It throws if anything was changed or moved.
  const open = async (board, code, memberId, activity, v, data) => {
    const m = JSON.parse(data);
    const key = await sharedKey(board.pair.privateKey, m.s, code, board.pub, m.s);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(m.iv), additionalData: bound(code, memberId, activity, v) }, key, unb64u(m.box));
    return JSON.parse(dec.decode(plain));
  };

  // ---- A member ----

  const BEAT_MS = 10000;        // a check of the link this often
  const DEAD_BEATS = 2.5;       // nothing heard for this many checks: the link is dead
  const RETRY_MS = 1000;        // the first wait before a new connection, a random half to one and a half of it
  const RETRY_MAX_MS = 30000;
  const LOST_WAITS_MS = [5000, 15000, 15000, 15000, 15000, 15000, 15000, 15000]; // a room that's gone may be on its way back
  const STOPS = { otherApp: 'otherApp', roomLocked: 'locked', roomFull: 'full', removed: 'removed', rateLimited: 'wait', notAllowed: 'signin' };

  /*
   * opts: url, the server's address. code. fp, the board's fingerprint from the link, or ''. beat, the check's time in
   * ms. on(what, detail), which hears:
   *   'status'  { status, why }: connecting, in, reconnecting, or stopped with why (notFound, otherApp, locked, full,
   *             removed, wait, signin, replaced, closed, wrongBoard)
   *   'state'   the board's state, parsed, when it's new, and 'room' { host, show, locked } when that changes
   *   'answer'  { activity, plain, saved, closed } when an answer of this page is sent, saved, or refused
   *   'reset'   the room started its members over, so this page's answers are gone
   */
  function member(opts) {
    const code = opts.code, beat = opts.beat || BEAT_MS, on = opts.on || (() => {});
    const store = `21board-join:${code}`;
    let ws = null, me = null, stopped = false, joined = false, everIn = false, heardAt = 0, opens = 0, fails = 0, lost = 0;
    let retryMs = RETRY_MS, retryTimer = null, beatTimer = null;
    let memberId = null, state = null, stateV = 0, wrongBoard = false;
    const room = { host: true, show: 'none', locked: false };
    const answers = {};   // activity -> { v, plain, saved, closed }
    let line = Promise.resolve();   // one seal at a time, so versions go out in order

    const status = (s, why) => on('status', { status: s, why: why || '' });
    const save = () => { try { sessionStorage.setItem(store, JSON.stringify({ memberId, answers })); } catch (e) { /* no storage here */ } };
    const restore = () => {
      try {
        const kept = JSON.parse(sessionStorage.getItem(store));
        if (kept && kept.memberId === memberId) for (const [a, x] of Object.entries(kept.answers)) if (!answers[a]) answers[a] = Object.assign(x, { saved: false });
      } catch (e) { /* none kept */ }
    };
    const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };

    function stop(why) {
      stopped = true;
      clearTimeout(retryTimer); clearInterval(beatTimer);
      if (ws) { const old = ws; ws = null; old.close(); }
      status('stopped', why);
    }

    function connect() {
      if (stopped) return;
      clearTimeout(retryTimer);
      joined = false;
      const s = ws = new WebSocket(opts.url);
      let opened = false;
      heardAt = Date.now();
      s.onmessage = e => { if (ws !== s) return; opened = true; heardAt = Date.now(); let m; try { m = JSON.parse(e.data); } catch (err) { return; } hear(m); };
      s.onclose = () => {
        if (ws !== s) return;
        ws = null; joined = false;
        if (stopped) return;
        // A link that never opens, a few times in a row, is most often a sign-in that ran out
        if (!opened && ++fails >= 3 && !everIn) return stop('signin');
        status(everIn ? 'reconnecting' : 'connecting');
        retryTimer = setTimeout(connect, retryMs * (0.5 + Math.random()));
        retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
      };
    }

    function hear(m) {
      switch (m.type) {
        case 'config':
          opens++;
          send({ type: 'room.join', app: '21board', code });
          break;
        case 'room.joined': {
          fails = 0; lost = 0; retryMs = RETRY_MS;
          const same = m.memberId === memberId;
          memberId = m.memberId;
          if (!everIn) restore();
          save();
          joined = everIn = true;
          Object.assign(room, { host: m.host, show: m.show, locked: m.locked });
          on('room', Object.assign({}, room));
          if (m.state) newState(m.state);
          status('in');
          // The server says what it holds. What this page has that's newer goes again, and after a restart, all of it.
          for (const [activity, a] of Object.entries(answers)) {
            const held = same || !Object.keys(m.slots).length ? m.slots[activity] : undefined;
            if (held >= a.v) { a.saved = true; on('answer', Object.assign({ activity }, a)); } else put(activity);
          }
          break;
        }
        case 'state':
          newState(m);
          break;
        case 'room.info':
          if (m.memberId && m.memberId !== memberId) {
            memberId = m.memberId;
            for (const a of Object.keys(answers)) delete answers[a];
            save();
            on('reset', {});
          }
          Object.assign(room, { host: m.host, show: m.show, locked: m.locked });
          on('room', Object.assign({}, room));
          break;
        case 'slot.ok': {
          const a = answers[m.activity];
          if (!a) break;
          if (m.closed) a.closed = true; else if (m.v >= a.v) a.saved = true;
          on('answer', Object.assign({ activity: m.activity }, a));
          break;
        }
        case 'replaced':
          stop('replaced');
          break;
        case 'room.closed':
          try { sessionStorage.removeItem(store); } catch (e) { /* no storage here */ }
          stop(m.why === 'removed' ? 'removed' : 'closed');
          break;
        case 'error':
          if (joined) break;
          if (STOPS[m.errorType]) { stop(STOPS[m.errorType]); break; }
          // No such code. A page that was in may be ahead of its board after a restart, so it asks again for a while.
          if (!everIn || lost >= LOST_WAITS_MS.length) { stop(everIn ? 'closed' : 'notFound'); break; }
          status('reconnecting');
          clearTimeout(retryTimer);
          retryTimer = setTimeout(() => send({ type: 'room.join', app: '21board', code }), LOST_WAITS_MS[lost++] * (beat / BEAT_MS));
          break;
      }
    }

    // The board's state. With a fingerprint from the link, a state from any other board is refused, and nothing more is sent.
    async function newState(s) {
      if (!(s.v > stateV)) return;
      let data;
      try { data = JSON.parse(s.data); } catch (e) { return; }
      if (!data || typeof data !== 'object') return;
      if (opts.fp && (typeof data.key !== 'string' || await fingerprint(data.key).catch(() => '') !== opts.fp)) {
        wrongBoard = true;
        return stop('wrongBoard');
      }
      if (!(s.v > stateV)) return;
      stateV = s.v; state = data;
      on('state', data);
      for (const activity of Object.keys(answers)) if (!answers[activity].saved && !answers[activity].closed) put(activity);
    }

    // Seals this page's answer for an activity and sends it, once it's in and has the board's key
    function put(activity) {
      line = line.then(async () => {
        const a = answers[activity], id = memberId;
        if (!a || !joined || wrongBoard || !state || typeof state.key !== 'string') return;
        const data = await seal(me, state.key, code, id, activity, a.v, a.plain);
        if (joined && id === memberId && answers[activity] === a) send({ type: 'slot.put', activity, v: a.v, data });
      }).catch(() => {});
    }

    function check() {
      if (stopped) return;
      if (!ws) { clearTimeout(retryTimer); return connect(); }
      if (Date.now() - heardAt > beat * DEAD_BEATS) { const old = ws; old.onclose(); old.close(); return; }
      send({ type: 'hb' });
    }

    (async () => {
      me = await keyPair();
      status('connecting');
      connect();
      beatTimer = setInterval(check, beat);
      // Back online, or shown again: check the link now
      addEventListener('online', check);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    })();

    return {
      // This page's answer for an activity. A new one replaces the last.
      answer(activity, plain) {
        const before = answers[activity];
        answers[activity] = { v: Math.max(Date.now(), before ? before.v + 1 : 0), plain, saved: false, closed: false };
        save();
        on('answer', Object.assign({ activity }, answers[activity]));
        put(activity);
      },
      answers: () => answers,
      opens: () => opens,
      stop
    };
  }

  root.Room21 = { member, keyPair, fingerprint, seal, open, b64u, unb64u };
})(self);
