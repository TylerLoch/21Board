// 21Board Helper, websites: who is helped, and who never is. Plain data and functions, for the background page and Node.
//
// A website refuses a window with X-Frame-Options, or with frame-ancestors in its Content Security Policy. The rules
// here take that off one frame only when 21Board is the tab's top page (topDomains, from Chrome 141), 21Board's own page
// asked for the frame (initiatorDomains), and the website isn't on the never list. They're tied to the request, not to a
// tab. So there's nothing to turn on or off, and nothing for another page to inherit.
(function (root) {
  'use strict';
  // Never helped: the district's own sites, and pages that hold an account, mail, or money. Each covers its subdomains.
  // Sign-in pages aren't here on purpose. A website's own sign-in is helped like any other page.
  const NEVER = ['ccsd21.org',
    'myaccount.google.com', 'admin.google.com', 'passwords.google.com', 'myactivity.google.com', 'takeout.google.com',
    'payments.google.com', 'pay.google.com', 'mail.google.com', 'gmail.com',
    'account.microsoft.com', 'account.live.com', 'myaccount.microsoft.com', 'mysignins.microsoft.com', 'admin.microsoft.com',
    'outlook.office.com', 'outlook.office365.com', 'outlook.live.com',
    'chromewebstore.google.com', 'chrome.google.com'];
  // Nor an address with one of these as a whole part of its path, such as /cart/checkout.
  const PATHS = ['checkout', 'payment'];
  // Where websites send people to sign in. A pop-up there gets a real window.
  const SIGNIN = ['accounts.google.com', 'login.microsoftonline.com', 'login.live.com', 'appleid.apple.com', 'clever.com', 'launchpad.classlink.com'];
  // The ends of nearly every website's name, for one rule below (hold): these, and every one of two letters. A login with
  // another works too, unless its first page moves on at once. Then it opens in the website's window instead.
  const AZ = Array.from('abcdefghijklmnopqrstuvwxyz');
  const TOPS = ['com', 'org', 'net', 'edu', 'gov', 'app', 'dev', 'cloud', 'school', 'info', 'education', 'academy', 'google',
    'microsoft'].concat(AZ.flatMap(a => AZ.map(b => a + b)));
  const other = tab => tab ^ 2 ** 30;   // the number of a tab's second rule. other() of that is the tab again.

  // What IT types: "example.org", "https://example.org/", "*.example.org", "example.org:443". '' when it's no host.
  function hostOf(value) {
    let h = (typeof value === 'string' ? value : '').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/:?#].*$/, '').replace(/\.+$/, '').replace(/^\*\./, '');
    if (!h || /\s/.test(h)) return '';
    try { h = new URL('http://' + h).hostname; } catch (e) { return ''; }
    return /^[a-z0-9.-]+$/.test(h) && h.includes('.') ? h : '';
  }
  const hosts = list => Array.from(new Set((Array.isArray(list) ? list : []).map(hostOf).filter(Boolean))).slice(0, 1000);
  const under = (h, d) => h === d || h.endsWith('.' + d);
  // An address a website can have: https, and http in a test build. null for the rest.
  function web(url, test) {
    try { const u = new URL(url); return typeof url === 'string' && (u.protocol === 'https:' || (test && u.protocol === 'http:')) ? u : null; } catch (e) { return null; }
  }
  const nameOf = u => u.hostname.replace(/\.+$/, '');

  // b21: { boards: [{ origin, host, base }], test }, from origin.js. No two boards share an origin. more: IT's neverSites.
  function make({ boards, test }) {
    const HOSTS = boards.map(b => b.host), OWN = Array.from(new Set(HOSTS.concat(NEVER)));
    const ours = origin => boards.find(b => b.origin === origin) || null;
    const at = url => { const u = web(url, test), b = u && ours(u.origin); return b && u.pathname.startsWith(b.base) ? u.pathname.slice(b.base.length) : null; };
    const board = url => { const p = at(url); return p === '' || p === 'index.html'; };
    const widget = url => at(url) === 'widgets/mini-browser/index.html';
    const player = url => at(url) === 'widgets/youtube-player/index.html';
    const never = (url, more = []) => {
      const u = web(url, test);
      return !u || OWN.concat(more).some(d => under(nameOf(u), d)) || u.pathname.toLowerCase().split('/').some(p => PATHS.includes(p));
    };
    const signin = url => { const u = web(url, test); return !!u && SIGNIN.some(d => under(nameOf(u), d)); };
    // Whether a pop-up from the website at `site` gets a real window: only to sign in, and not from that sign-in's own pages.
    const popup = (url, site, more = []) => {
      const u = web(url, test), s = web(site, test);
      return !!u && !never(url, more) && SIGNIN.some(d => under(nameOf(u), d) && !(s && under(nameOf(s), d)));
    };

    const frame = extra => Object.assign({ resourceTypes: ['sub_frame'], topDomains: HOSTS }, extra);
    const asked = extra => frame(Object.assign({ initiatorDomains: HOSTS, excludedRequestDomains: OWN }, extra));
    const drop = header => ({ type: 'modifyHeaders', responseHeaders: [{ header, operation: 'remove' }] });
    // 21Board is only ever on https. A page at its name on http, or at a name under it, would count as 21Board above. So
    // Chrome asks for https before anything leaves the device, and never falls back. Stays on with IT's switch off.
    const safe = boards.every(b => b.origin.startsWith('https:')) ? [{ id: 4, priority: 10, action: { type: 'upgradeScheme' }, condition: { resourceTypes: ['main_frame', 'sub_frame'], requestDomains: HOSTS, urlFilter: '|http://' } }] : [];
    // The rules built into the Helper (rules.json).
    const built = () => [
      { id: 1, priority: 1, action: drop('x-frame-options'), condition: asked({ responseHeaders: [{ header: 'x-frame-options' }] }) },
      { id: 2, priority: 1, action: drop('content-security-policy'), condition: asked({ responseHeaders: [{ header: 'content-security-policy', values: ['*frame-ancestors*'] }] }) },
      { id: 3, priority: 2, action: { type: 'allow' }, condition: frame({ regexFilter: `^[a-z]+://[^/?#]+(/[^/?#]*)*/(${PATHS.join('|')})([/?#]|$)` }) }
    ].concat(safe);
    // IT's settings, as rules above those. An allow rule leaves the website's headers as they came. They stay in place
    // while the Helper sleeps, and it reads its settings back from them when it wakes.
    const OFF = 1, MORE = 2;
    const readSettings = v => ({ on: !(v && v.on === false), never: hosts(v && v.neverSites) });
    const added = s => [].concat(s.on ? [] : [{ id: OFF, priority: 4, action: { type: 'allow' }, condition: frame() }],
      s.never.length ? [{ id: MORE, priority: 3, action: { type: 'allow' }, condition: frame({ requestDomains: s.never }) }] : []);
    const settingsIn = rules => ({ on: !rules.some(r => r.id === OFF), never: (rules.find(r => r.id === MORE) || { condition: { requestDomains: [] } }).condition.requestDomains.slice() });
    // While a sign-in window is open, only the sign-in moves it on. The website that opened it (from: its hosts) can send it
    // only to a sign-in page, or back to one the sign-in went on to (went: their hosts), such as a school's login. Nor can
    // a page with no origin of its own. Chrome gives that one no name, so the second rule stops every asker but the names
    // there are. Listing only went there isn't enough: Chrome takes a moment, and a login's first page often moves on at once.
    const hold = (tab, from, went) => {
      const stop = (id, asker) => ({ id, priority: 9, action: { type: 'block' }, condition: Object.assign({ resourceTypes: ['main_frame'], tabIds: [tab], excludedRequestDomains: SIGNIN.concat(went) }, asker) });
      return (from.length ? [stop(tab, { initiatorDomains: from })] : []).concat(stop(other(tab), { excludedInitiatorDomains: TOPS.concat(went) }));
    };
    return { ours, board, widget, player, never, signin, popup, built, readSettings, added, settingsIn, hold, web: url => web(url, test) };
  }

  const api = { NEVER, PATHS, SIGNIN, TOPS, other, hostOf, hosts, under, make };
  root.B21SiteRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
