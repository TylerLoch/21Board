// 21Board Helper: school sites. Builds the frame rules from IT's frameSites list. Pure: sw.js applies them.
// A listed site's X-Frame-Options, and a CSP that has frame-ancestors (unless it already names the board), are taken off
// its frames, only in 21Board's own tabs (tabIds), and only while the top page is 21Board's host (topDomains, from
// Chrome 141). Chrome 140 and older get no rules, by Chrome's version. They would refuse topDomains anyway: Chrome
// refuses a rule with a key it doesn't know, so a rule can't widen by accident. A Chrome that lists its keys (145 and
// newer) and lacks one of these gets none either. Chrome 141 to 144 have topDomains but don't list their keys, so the
// rules are always sent with it.
(function (root) {
  'use strict';
  // Never helped, whatever IT lists: 21Board's sibling apps, sign-in and account pages, the Web Store, and Drive.
  const NEVER = [
    'ccsd21.org',
    'accounts.google.com', 'myaccount.google.com', 'admin.google.com', 'mail.google.com', 'gmail.com',
    'passwords.google.com', 'myactivity.google.com', 'takeout.google.com', 'payments.google.com', 'pay.google.com',
    'login.microsoftonline.com', 'login.microsoft.com', 'login.windows.net', 'login.live.com',
    'account.microsoft.com', 'account.live.com', 'myaccount.microsoft.com', 'mysignins.microsoft.com',
    'admin.microsoft.com', 'outlook.office.com', 'outlook.office365.com', 'outlook.live.com',
    'chromewebstore.google.com', 'chrome.google.com',
    'clever.com', 'launchpad.classlink.com', 'drive.google.com', 'docs.google.com'
  ];
  const NEED = ['tabIds', 'topDomains', 'responseHeaders', 'excludedResponseHeaders'];
  const FROM = 141;   // (topDomains)

  // What admins type: "pbskids.org", "https://pbskids.org/", "www.example.org:443", "*.example.org". Names in other
  // scripts become the ASCII (punycode) form Chrome uses. requestDomains already covers subdomains.
  function normalizeHost(value) {
    let host = String(value == null ? '' : value).trim().toLowerCase()
      .replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/:?#].*$/, '').replace(/\.$/, '').replace(/^\*\./, '');
    if (!host || /\s/.test(host)) return '';
    try { host = new URL('http://' + host).hostname; } catch (e) { return ''; }
    return /^[a-z0-9.-]+$/.test(host) && host.includes('.') ? host : '';
  }
  const under = (h, d) => h === d || h.endsWith('.' + d);
  function never(host) { return NEVER.concat(host ? [host] : []); }
  // IT's list, normalized, without duplicates and without anything the never list covers.
  function sitesOf(list, host) {
    const nv = never(normalizeHost(host)), out = [];
    for (const s of Array.isArray(list) ? list : []) {
      const h = normalizeHost(s);
      if (h && !out.includes(h) && !nv.some(d => under(h, d))) out.push(h);
    }
    return out;
  }
  // Chrome's major version, from navigator.userAgent, or null where it doesn't say.
  function chromeMajor(ua) { const m = /Chrome\/(\d+)/.exec(String(ua || '')); return m ? +m[1] : null; }
  // Whether this Chrome can help: it lists every key these need, or lists none, and it's 141 or newer. A version it
  // can't read is tried, as with no keys.
  const able = (keys, major) => (!Array.isArray(keys) || NEED.every(k => keys.includes(k))) && !(Number.isFinite(major) && major < FROM);

  // The rules for the board's tabs. keys: Object.values(chrome.declarativeNetRequest.RuleConditionKeys), or null where
  // Chrome doesn't list them (then the rules are tried, and a refusal means none). major: chromeMajor's.
  function rules({ sites, host, tabs, keys, major = null }) {
    host = normalizeHost(host);
    const list = sitesOf(sites, host);
    const tabIds = Array.isArray(tabs) ? Array.from(new Set(tabs.filter(t => Number.isInteger(t) && t >= 0))).sort((a, b) => a - b) : [];
    if (!list.length || !tabIds.length || !host || !able(keys, major)) return [];
    const base = () => ({ resourceTypes: ['sub_frame'], tabIds: tabIds.slice(), topDomains: [host], requestDomains: list.slice(), excludedRequestDomains: never(host) });
    return [
      { id: 1, priority: 1,
        action: { type: 'modifyHeaders', responseHeaders: [{ header: 'x-frame-options', operation: 'remove' }] },
        condition: Object.assign(base(), { responseHeaders: [{ header: 'x-frame-options' }] }) },
      { id: 2, priority: 1,
        action: { type: 'modifyHeaders', responseHeaders: [{ header: 'content-security-policy', operation: 'remove' }] },
        condition: Object.assign(base(), {
          responseHeaders: [{ header: 'content-security-policy', values: ['*frame-ancestors*'] }],
          excludedResponseHeaders: [{ header: 'content-security-policy', values: ['*' + host + '*'] }] }) }
    ];
  }
  // For status and hello: how many sites IT listed that can be helped, and whether this Chrome can help at all.
  function state({ sites, host, keys, major = null }) { return { sites: sitesOf(sites, host).length, able: able(keys, major) }; }
  // The listed site whose rules reach a frame at this address, or '' (not listed, or on the never list).
  function siteOf({ url, sites, host }) {
    let h = '';
    try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') h = u.hostname; } catch (e) { return ''; }
    host = normalizeHost(host);
    if (!h || !host || never(host).some(d => under(h, d))) return '';
    return sitesOf(sites, host).find(d => under(h, d)) || '';
  }

  const api = { NEVER, normalizeHost, sitesOf, chromeMajor, rules, state, siteOf };
  root.B21Frames = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
