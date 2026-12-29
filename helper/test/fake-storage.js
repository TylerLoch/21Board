// A stand-in for chrome.storage.sync and chrome.storage.local, for the Helper's own tests and the board's (tests/lib.js).
// It counts as Chrome 153 does (probed): an item is its key plus its value's JSON, at most 8,192 bytes; 102,400 in all;
// 512 items; 120 set() calls a minute and 1,800 an hour. One set() is one write, however many keys. remove() and
// clear() aren't throttled. Errors carry Chrome's own messages. force() writes past every limit, as Chrome writes what
// arrives from Google (IGNORE_QUOTA).
'use strict';

const LIMITS = { QUOTA_BYTES: 102400, QUOTA_BYTES_PER_ITEM: 8192, MAX_ITEMS: 512, MAX_WRITE_OPERATIONS_PER_MINUTE: 120, MAX_WRITE_OPERATIONS_PER_HOUR: 1800 };
const size = (k, v) => Buffer.byteLength(k) + Buffer.byteLength(JSON.stringify(v));
const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

class FakeArea {
  constructor(opts = {}) {
    this.name = opts.name || 'sync';
    this.items = new Map();
    this.sets = [];            // the times of each set(), for the write limits
    this.now = opts.now || Date.now;
    this.limits = Object.assign({}, LIMITS, opts.limits || {});
    this.throttle = opts.throttle !== false;
    this.quota = opts.quota !== false;
    this.listeners = new Set();
    this.log = [];             // every call: ['set', keys] / ['remove', keys] / ['clear']
    Object.assign(this, this.limits);
    this.onChanged = { addListener: f => this.listeners.add(f), removeListener: f => this.listeners.delete(f) };
  }
  pick(keys) {
    if (keys == null) return Array.from(this.items.keys());
    if (typeof keys === 'string') return [keys];
    if (Array.isArray(keys)) return keys;
    return Object.keys(keys);
  }
  async get(keys) {
    const out = {};
    for (const k of this.pick(keys)) if (this.items.has(k)) out[k] = copy(this.items.get(k));
    if (keys && typeof keys === 'object' && !Array.isArray(keys)) for (const [k, d] of Object.entries(keys)) if (!(k in out)) out[k] = d;
    return out;
  }
  async getBytesInUse(keys) {
    let n = 0;
    for (const k of this.pick(keys)) if (this.items.has(k)) n += size(k, this.items.get(k));
    return n;
  }
  bytes() { let n = 0; for (const [k, v] of this.items) n += size(k, v); return n; }
  async set(obj) {
    const t = this.now();
    if (this.throttle) {
      this.sets = this.sets.filter(x => t - x < 3600e3);
      if (this.sets.filter(x => t - x < 60e3).length >= this.limits.MAX_WRITE_OPERATIONS_PER_MINUTE) throw new Error('This request exceeds the MAX_WRITE_OPERATIONS_PER_MINUTE quota.');
      if (this.sets.length >= this.limits.MAX_WRITE_OPERATIONS_PER_HOUR) throw new Error('This request exceeds the MAX_WRITE_OPERATIONS_PER_HOUR quota.');
    }
    if (this.quota) {
      for (const [k, v] of Object.entries(obj)) if (size(k, v) > this.limits.QUOTA_BYTES_PER_ITEM) throw new Error('Resource::kQuotaBytesPerItem quota exceeded');
      const after = new Map(this.items);
      for (const [k, v] of Object.entries(obj)) after.set(k, v);
      let n = 0;
      for (const [k, v] of after) n += size(k, v);
      if (n > this.limits.QUOTA_BYTES) throw new Error('Resource::kQuotaBytes quota exceeded');
      if (after.size > this.limits.MAX_ITEMS) throw new Error('Resource::kMaxItems quota exceeded');
    }
    this.sets.push(t);
    this.log.push(['set', Object.keys(obj)]);
    this.apply(obj, []);
  }
  async remove(keys) {
    keys = [].concat(keys);
    this.log.push(['remove', keys]);
    this.apply({}, keys);
  }
  async clear() {
    this.log.push(['clear']);
    this.apply({}, Array.from(this.items.keys()));
  }
  // Written past every limit: what arrives from Google's side.
  force(obj, gone = []) { this.apply(obj, gone); }
  apply(obj, gone) {
    const ch = {};
    for (const [k, v] of Object.entries(obj)) { const was = this.items.get(k); this.items.set(k, copy(v)); ch[k] = { oldValue: copy(was), newValue: copy(v) }; }
    for (const k of gone) if (this.items.has(k)) { ch[k] = { oldValue: copy(this.items.get(k)) }; this.items.delete(k); }
    if (Object.keys(ch).length) for (const f of this.listeners) { try { f(ch, this.name); } catch (e) { /* a listener's own problem */ } }
  }
}

module.exports = { FakeArea, LIMITS, size };
