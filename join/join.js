/*
 * 21Board's join page. It finds the code in its own address, or asks for it, joins the board's room through Room21
 * (room.js), and shows what the board has open. docs/JOIN.md has what a board puts in its state.
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const LANGS = ['en', 'es', 'ru', 'uk'];
  const lang = (navigator.languages || [navigator.language || 'en']).map(l => String(l).slice(0, 2).toLowerCase()).find(l => LANGS.includes(l)) || 'en';
  const w = key => (self.JOIN_WORDS[key] || {})[lang] || (self.JOIN_WORDS[key] || {}).en || '';
  document.documentElement.lang = lang;
  document.title = w('title');
  for (const el of document.querySelectorAll('[data-w]')) el.textContent = w(el.dataset.w);

  // The code: in the address as /join/K7RA, or after ? or # as c=K7RA. The board's fingerprint: after # as k=.
  const CODE = /^[A-Za-z0-9]{4,8}$/;
  const query = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
  const last = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  const given = [hash.get('c'), query.get('c'), last].find(c => c && CODE.test(c) && !/^(join|index)$/i.test(c)) || '';
  const fp = /^[A-Za-z0-9_-]{22}$/.test(hash.get('k') || '') ? hash.get('k') : '';
  // The server is this page's own. Only a page opened from this computer itself, as a test is, may name another.
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const url = (local && query.get('server')) || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  const beat = local && +query.get('beat') || undefined;

  let room = null, code = '', state = null, info = { host: true, show: 'none' }, status = { status: '', why: '' };

  const show = (el, on) => { el.hidden = !on; };
  function enter(message) {
    room = null; state = null;
    $('acts').replaceChildren();
    show($('me'), false); show($('again'), false); show($('note'), false);
    show($('enter'), true);
    $('status').textContent = message || '';
    $('code').focus();
  }
  $('code').oninput = () => { $('join').disabled = !CODE.test($('code').value.trim()); };
  $('enter').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim(); if (CODE.test(c)) join(c); };

  function join(c) {
    code = c.toUpperCase();
    show($('enter'), false);
    status = { status: 'connecting', why: '' };
    room = Room21.member({ url, code, fp, beat, on: heard });
    self.join21 = { room, code };   // for the tests
    render();
  }

  function heard(what, detail) {
    if (what === 'status') {
      status = detail;
      // A sign-in that ran out: one reload lets the school's sign-in page take over
      if (detail.why === 'signin' && !sessionStorage.getItem('21board-join:signin')) {
        sessionStorage.setItem('21board-join:signin', '1');
        location.reload();
        return;
      }
      if (detail.status === 'in') sessionStorage.removeItem('21board-join:signin');
      if (detail.why === 'notFound' || detail.why === 'otherApp') return enter(w('stop.' + detail.why));
    } else if (what === 'state') {
      state = detail;
    } else if (what === 'room') {
      info = detail;
    }
    render();
  }

  // The activities open now. One kind so far: a choice, with a question and two or more options.
  const open = () => (state && Array.isArray(state.acts) ? state.acts : [])
    .filter(a => a && typeof a.id === 'string' && a.kind === 'choice' && a.open !== false && Array.isArray(a.options) && a.options.length);

  function render() {
    if (!room) return;
    const stopped = status.status === 'stopped', inRoom = status.status === 'in';
    const mine = room.answers();
    const acts = inRoom ? open() : [];
    const needName = inRoom && state && state.names === true && !mine.me;
    $('status').textContent = stopped ? w('stop.' + status.why)
      : status.status === 'connecting' ? w('connecting')
      : status.status === 'reconnecting' ? w('reconnecting')
      : !info.host ? w('waiting.board')
      : !acts.length && !needName ? w('waiting.question') : '';
    show($('me'), needName);
    show($('again'), stopped && status.why !== 'removed' && status.why !== 'wrongBoard');
    $('again').textContent = status.why === 'replaced' ? w('use') : w('again');
    $('note').textContent = info.show === 'account' ? w('seen.account') : '';
    show($('note'), inRoom && info.show === 'account');
    $('acts').replaceChildren(...(needName ? [] : acts.map(a => card(a, mine[a.id]))));
  }

  function card(a, answer) {
    const box = document.createElement('section');
    box.className = 'act';
    box.dataset.id = a.id;
    const q = document.createElement('h2');
    q.textContent = String(a.q || '');
    box.append(q);
    a.options.slice(0, 12).forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'pick';
      const picked = !!answer && answer.plain && answer.plain.c === i;
      b.setAttribute('aria-pressed', String(picked));
      b.disabled = !!(answer && answer.closed);
      const e = document.createElement('span'); e.className = 'e'; e.textContent = String((o && o.e) || '');
      const t = document.createElement('span'); t.className = 't'; t.textContent = String((o && o.t) || '');
      b.append(e, t);
      if (Array.isArray(a.totals) && Number.isFinite(a.totals[i])) { const n = document.createElement('span'); n.className = 'n'; n.textContent = String(a.totals[i]); b.append(n); }
      if (picked && answer.saved) { const ok = document.createElement('span'); ok.className = 'ok'; ok.textContent = '✓'; ok.setAttribute('aria-label', w('saved')); b.append(ok); }
      b.onclick = () => room.answer(a.id, { c: i });
      box.append(b);
    });
    if (answer && answer.closed) { const c = document.createElement('p'); c.className = 'small'; c.textContent = w('closed'); box.append(c); }
    return box;
  }

  $('me').onsubmit = e => {
    e.preventDefault();
    const name = $('name').value.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (name && room) room.answer('me', { name });
  };
  $('again').onclick = () => location.reload();

  if (given) join(given); else enter('');
})();
