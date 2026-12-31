/*
 * 21Board, section 13d: Board Sync's merge. index.html loads it before board.js, which gives it its helpers and waits for it.
 *
 * Every device linked to one folder shares one board: each writes its own whole-board file there (section 13b,
 * Link) and merges the others' into its records, one small part at a time (a page's name, a window's place, its
 * content...). Each part carries a version: [by, vv, t] (who changed it last, a version vector, and the change's
 * wall-clock time), so that "did only one side change this since the last version both had?" is answered by
 * comparing vectors, with no base copy kept. The ledger (link:sync, link:mine-<page uid>) holds this device's
 * fingerprints and versions, never the board's values. Rules: a part changed on one side only is taken; equal
 * values never clash; content changed on both keeps both (the later stays in the window, the other becomes a
 * labelled copy beside it, made by the device whose version lost); other parts take the later change; an edit
 * the deleting device hadn't seen brings a deleted window or page back. See docs/DATA-FORMAT.md, "Board Sync".
 * A device file names the pictures in windows' content by their files in the folder's Photos (picType, slim): a
 * name and the picture it stands for are one version (vh.data), and plan puts the picture back when it writes the
 * content (fill), holding the content while its picture isn't here.
 * In Chrome (Board in Chrome, opts.bare) a file carries no picture, so there a content's fingerprint is of the content
 * without the teacher's own images it carries (bare), the same on every device whichever it has. plan puts back the
 * images this device has (mend), and rekey turns the ledger's fingerprints as a device moves between Chrome and a folder.
 * A file for the other device in Live sync (encode's whole, board.js, section 13f) carries every image, whichever kind
 * its writer's fingerprints are. A device in Chrome reads it as one from Chrome, and the images beside (peer.images), by
 * their ids: plan puts each in the content that lacks it, as the same version (opts.brought).
 * The code is pure (no DOM, storage or clock: time comes in opts), so tests/merge.js runs it in Node.
 * MergeUI, in board.js, shows what a merge did and undoes it.
 */
// The release this file belongs to. board.js never runs a merge from another one.
self.BOARD21_MERGE_BUILD = '44c77dbd';   // written by tools/release.js, never by hand
// from: board.js's own clone, sameJSON, and hash53.
self.BOARD21_MERGE = from => {
  'use strict';
  const { clone, sameJSON, hash53 } = from;
  // #region Board Sync merge
  const Merge = (() => {
    // #region Not words: saved names, and what a file leaves out
    // Every device saves and compares the names (page1 and photo copy DATA_NAMES'), and LEFT_OUT only reaches the console.
    const MERGE_NAMES = { page1: 'Page 1', photo: 'Photo', pinned: 'Pinned' };
    const LEFT_OUT = { win: wid => `window ${wid}`, page: uid => `page ${uid}`, pin: wid => `pin ${wid}`, deletedPage: 'deleted page', deletedWindow: 'deleted window' };
    // #endregion
    const PAGE_PARTS = ['name', 'look', 'size', 'pos', 'photo', 'photoLook'];
    const PAGE_BACK = ['name', 'look', 'size', 'photo', 'photoLook'];   // an unseen edit to one brings a deleted page back (moving it doesn't)
    // language: the window's language (inst.language, from 2026.11.28-1), the later change winning, as for its name. A
    // version is stamped only for a language chosen, or English chosen after one (Rule 1, see stamp), so a device that
    // updates never stamps English over a language chosen elsewhere.
    // pin: the pin a page's window shows (its wid), and name: a pin's name (2026.11.29-5). Both follow the language
    // rules exactly (Rule 1 and Rule 2).
    const WIN_PARTS = ['rect', 'open', 'data', 'conf', 'label', 'language', 'pin', 'name'];
    // An unseen edit to one brings a deleted window or page back (its language doesn't: Rule 2). Every window's
    // fingerprint (keepH, winH) is as it was on 2026.11.27-1, whatever its language, and a tombstone that release wrote,
    // whose cover has no language, still covers the window.
    const WIN_BACK = ['rect', 'open', 'data', 'conf', 'label'];
    // (a window's parts in its file's fingerprint while it has a version of its language, but none of pin or name: as
    // 2026.11.29-4 wrote it)
    const WIN_LANG = ['rect', 'open', 'data', 'conf', 'label', 'language'];
    // The parts that get no version while null and never chosen (Rule 1).
    const NULL_PARTS = ['language', 'pin', 'name'];
    // Pinned widgets (2026.11.29-5): the pins go through the merge as one more page, with this uid and board id, whose
    // windows are the pins (pin:<widgetId>:<n>, pdata:, pconf:). It never shows and is never a page anywhere. A window
    // that shows a pin is numbered from PIN_N. SYNC_V: the highest sync.v this release reads and writes (6 in Chrome while a
    // content names an image that isn't in the file, see encode; 5 while a version in the file has a move, see MOVE; 4 while
    // the file has one of the teacher's own images, see encode; 3 once a board in the folder has had a pin; 2, byte for byte
    // as 2026.11.29-4, before).
    const PIN_UID = 'pinned-widgets', PIN_B = 0, PIN_N = 1000, SYNC_V = 6;
    // The teacher's own images in the Symbol Picker (board.js, MyImages) are pins of a widget no one has. They merge as any
    // pin does. A change to one is no risk, is never said, and never saves a Board history version: a window that uses an
    // image has its own copy.
    const IMAGES = 'my-image', isImage = wid => typeof wid === 'string' && wid.startsWith(IMAGES + '@');
    // The parts whose unseen edit brings a deleted unit back: a pin's also its name (renaming a pin unpinned elsewhere
    // brings it back, as pages do); a page window that shows a pin only its content (a move or resize made before it saw
    // the close never brings a closed pinned window back, but an older release's typing still does).
    const backOf = (P, W) => (P && P.pins ? WIN_BACK.concat('name') : W && W.pinSet ? ['data', 'conf'] : WIN_BACK);
    // A window's record keys: a pin's are pin:, pdata: and pconf:.
    const keyOf = (kind, b, ik) => (b === PIN_B ? `${{ inst: 'pin', data: 'pdata', conf: 'pconf' }[kind]}:${ik}` : `${kind}:${b}:${ik}`);
    // The ledger's record of a page: the pins' page is link:pinned (an older tab would read a link:mine-* it can't match
    // to a page as a page deleted here).
    const mineKey = uid => (uid === PIN_UID ? 'link:pinned' : `link:mine-${uid}`);
    // The board's theme, accent color, text style, default widget language and Reduce motion (settings.theme,
    // settings.accent and settings.accentColor, settings.letters, settings.widgetLanguage, settings.motion): on every
    // device linked to the folder, the later change winning, as for a page's name. (The device's other settings, and the
    // page shown, stay its own.) Everything below that handles them goes through STYLE_PARTS. (tests/merge.js stands in for the releases before
    // 2026.11.18-2 and 2026.11.17-2 with 2026.11.27-1's region, tests/fixtures, without 'accentColor', and 'letters' too.)
    // accentColor: the accent chosen from 2026.11.18-2 ('' before any), see accentShown.
    // motion: Reduce motion, from 2026.12.11-8. A quiet part: a file names it only once someone has turned it on (it has a
    // version) or it isn't the default, so a board where nobody has is written byte for byte as before (encode).
    const STYLE_PARTS = ['theme', 'accent', 'letters', 'accentColor', 'widgetLanguage', 'motion'], THEMES = ['light', 'dark', 'system'], LETTER_KEYS = ['standard', 'legible', 'early'];
    const STYLE_DEF = { theme: 'system', accent: 'blue', letters: 'standard', accentColor: '', widgetLanguage: 'en', motion: 'auto' }, QUIET_STYLE = ['motion'];
    const styleOk = (k, v, H) => (k === 'theme' ? THEMES.includes(v) : k === 'accent' ? H.accentOk(v) : k === 'accentColor' ? v === '' || H.accentColorOk(v)
      : k === 'letters' ? LETTER_KEYS.includes(v) : k === 'widgetLanguage' ? LANGS.includes(v) : k === 'motion' ? v === 'auto' || v === 'less' : false);
    // Ids: a window's or pin's (wid), a device's, a version's key, and a widget's. The ledger and a deletion's cover are
    // plain objects keyed by them, and storage gives them back as plain ones. So the name of something every object has,
    // such as constructor, is never one, nor a page's (UID_RE). A window or page with one gets a new id at the next
    // round (stamp). In a file, it's left out, and nothing is deleted (decode).
    const WID_RE = /^(?!(?:__\w+__|constructor|hasOwnProperty|isPrototypeOf|propertyIsEnumerable|toLocaleString|toString|valueOf)$)[\w.@~-]{1,120}$/;
    const DEV_RE = /^[0-9a-z]{12}$/, KEY_RE = /^(?!constructor$)[0-9a-z]{1,40}$/, WIDGET_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
    // An id in a file is text, never anything else that only reads as one.
    const isId = (re, v) => typeof v === 'string' && re.test(v);
    const DAY = 864e5;
    // (remadeMs: a record a merge deleted, made again this long after it, is a change made after seeing that, see stamp)
    const DEF = { goneMs: 30 * DAY, peerGoneMs: 365 * DAY, aheadMs: DAY, undoMs: 20000, scale: 0.8, remadeMs: 10000 };
    const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    const vscale = v => (typeof v === 'number' && v >= 0.5 && v <= 2 ? v : null);
    const hj = v => hash53(JSON.stringify(v === undefined ? null : v));
    const NULL_H = hj(null), TRUE_H = hj(true), FALSE_H = hj(false);
    const sortBy = (list, key) => list.slice().sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
    const r2 = v => Math.round(v * 100) / 100;

    // ---- versions: [by, vv, t] (+ 'u': made by the Undo of a merge); inside, objects that also carry their part's
    // fingerprint h, the value (val, has) where it is known, and where the value is (src: 'local', 'pending' or a device)
    const leq = (a, b) => { for (const k in a) if (a[k] > (b[k] || 0)) return false; return true; };
    // MOVE: how often the board itself moved a First/Then window's old photos (board.js, MyImages.movePhotos), counted in
    // the vector beside the devices'. It's no change of anyone's: the version keeps who made it and when, so every device
    // that moves the same content makes the same version, and any change made without seeing the move replaces it. That
    // window's content, still with its old photos, is then moved again, as the same version everywhere. leqMove leaves it out.
    // (prints: what such a change is flagged with, the fingerprint of the content it moved, of each kind if they differ)
    const MOVE = 'moved', unmoved = vv => { if (!(MOVE in vv)) return vv; const o = Object.assign({}, vv); delete o[MOVE]; return o; }, leqMove = (a, b) => leq(unmoved(a), b);
    const prints = val => { const a = hj(val), b = hj(bare(val)); return a === b ? a : [a, b]; };
    const vjoin = (a, b) => { const o = Object.assign({}, a); for (const k in b) if (!(o[k] >= b[k])) o[k] = b[k]; return o; };
    const nOf = v => v.vv[v.by] || 0;
    // v is older than w: w includes it, or w includes a later change to this part by v's device. (A device's changes to
    // a part follow one another, each made on what that device showed then; one that lost was kept as a copy by that
    // device at once. A version that joined others' vectors in, made by a device that kept a copy, emptied content or
    // found equal values, still names the device whose value it holds: a later change by that device replaces it, and
    // is no clash with that device's own older value.)
    const superseded = (v, w) => (leqMove(v.vv, w.vv) && !leq(w.vv, v.vv)) || (w.vv[v.by] || 0) > nOf(v);
    // v is within what a deletion's cover had seen: the vector, or that device's change at v's counter or a later one.
    // (An image only a move put in Mine: a deletion of it stands, seen or not.)
    const covered = (v, C) => v.by === MOVE || leq(v.vv, C || {}) || ((C || {})[v.by] || 0) >= nOf(v);
    // (the vector's devices in one order: a version joined from the same ones in another order is the same version,
    // and its file and ledger mustn't change with it)
    const sortVV = vv => { const o = {}; for (const k of Object.keys(vv).sort()) o[k] = vv[k]; return o; };
    const arr = v => (v.u ? [v.by, sortVV(v.vv), v.t, 'u'] : [v.by, sortVV(v.vv), v.t]);
    const ver = (a, x) => Object.assign({ by: a[0], vv: a[1], t: a[2], u: a[3] === 'u' }, x);
    // 1 a version, 2 one this release doesn't know (a newer 21Board), 0 not one
    function okV(a) {
      if (!Array.isArray(a)) return 0;
      if (a.length > 4 || (a.length === 4 && a[3] !== 'u')) return typeof a[0] === 'string' && a[1] && typeof a[1] === 'object' ? 2 : 0;
      if (a.length < 3 || typeof a[0] !== 'string' || !KEY_RE.test(a[0]) || !a[1] || typeof a[1] !== 'object' || Array.isArray(a[1]) || typeof a[2] !== 'number' || !isFinite(a[2])) return 0;
      const ks = Object.keys(a[1]);
      if (!ks.length || ks.length > 500) return 0;
      for (const k of ks) if (!KEY_RE.test(k) || typeof a[1][k] !== 'number' || !isFinite(a[1][k]) || a[1][k] < 0) return 0;
      return a[1][a[0]] > 0 ? 1 : 0;
    }
    // Which of two concurrent versions is the later: the larger (n, by), then h. It decides where things go, never
    // whether something is kept. rank (set up only for Link's 'join' mode) puts this device's own versions first.
    const later = (a, b, rank) => (rank ? rank(a) - rank(b) : 0) || (nOf(a) - nOf(b)) || (a.by < b.by ? -1 : a.by > b.by ? 1 : 0) || (a.h < b.h ? -1 : a.h > b.h ? 1 : 0);

    // The helpers the board passes in (tests/merge.js passes its own): a rect at another scale, a color, a photo's look.
    function helpers(o = {}) {
      return {
        scaleRect: o.scaleRect || ((r, k) => ({ x: r2(r.x * k), y: r2(r.y * k), w: r2(r.w * k), h: r2(Math.max(10, r.h - 40) * k + 40) })),
        bgColor: o.bgColor || (c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : null)),
        look: o.normalizePhotoSettings || (v => (v && typeof v === 'object' ? v : null)),
        photoKeyOf: o.photoKeyOf || (m => (m ? `${m.addedAt}-${m.bytes}-${m.w}x${m.h}` : null)),
        canvasFor: o.canvasFor || (sc => ({ w: Math.round(1920 / sc), h: Math.round(1080 / sc) })),
        scale: o.defaultScale || DEF.scale,
        accentOk: o.accentOk || (k => typeof k === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(k)),   // (the board passes its own: a key of ACCENTS, 'pink' or 'teal')
        accentColorOk: o.accentColorOk || (k => typeof k === 'string' && /^(?:[a-z][a-z0-9-]{0,23}|#[0-9a-f]{6})$/.test(k)),   // (the board's: a key of ACCENTS or '#rrggbb')
        UID_RE: o.UID_RE || /^(?!(?:constructor|hasOwnProperty|isPrototypeOf|propertyIsEnumerable|toLocaleString|toString)$)[A-Za-z0-9-]{8,64}$/, PHOTO_FILE_RE: o.PHOTO_FILE_RE || /^[0-9a-f]{32}\.(jpg|png|webp)$/,
        noPin: o.noPin || (() => false),   // (the board passes its own: a widget it never pins, a district app)
        bare: !!o.bare   // (in Chrome: a content's and a config's fingerprint is without the images it carries, see bare)
      };
    }
    // ---- the teacher's own images in a window's content or settings: it names each one, 'img:' and 24 hex digits, and
    // carries its bytes in one top-level field, b21pics ({ "<24 hex>": data URL }), last, in order, as the SDK writes it.
    // The id is the start of the SHA-256 of the bytes, so an id is one image, wherever it's found.
    const IMG_RE = /^img:[0-9a-f]{24}$/;
    // The content without the images it carries: the same on every device, whichever of them it has.
    const bare = val => { if (!isObj(val) || !('b21pics' in val)) return val; const o = Object.assign({}, val); delete o.b21pics; return o; };
    // The images it names, and of those, the ones it doesn't carry.
    function imagesOf(val) {
      const out = new Set(), walk = v => { if (typeof v === 'string') { if (v.length === 28 && IMG_RE.test(v)) out.add(v.slice(4)); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
      if (isObj(val)) walk(bare(val));
      return Array.from(out).sort();
    }
    const carries = (val, id) => isObj(val.b21pics) && (typeof val.b21pics[id] === 'string' || isRef(val.b21pics[id]));
    const lacks = val => imagesOf(val).filter(id => !carries(val, id));
    // The content with images added, or itself.
    function withPics(val, add) {
      const ids = Object.keys(add);
      if (!ids.length) return val;
      const all = Object.assign({}, val.b21pics, add), pics = {};
      for (const id of Object.keys(all).sort()) pics[id] = all[id];
      return Object.assign(bare(val) === val ? Object.assign({}, val) : bare(val), { b21pics: pics });
    }
    // Every image this device has, by its id: in its windows, on any page, open, closed, or just deleted, in its
    // pins, in what the ledger keeps of a merge or a clash, in Mine, then those the caller found elsewhere (more: Board history's).
    // It's worked out once, when a content first lacks one.
    function poolOf(local, ledger0, more) {
      let pool = null;
      const learn = v => { if (isObj(v)) for (const [id, src] of Object.entries(v)) if (typeof src === 'string' && !pool.has(id)) pool.set(id, src); };
      const fillPool = () => {
        pool = new Map();
        const pages = new Set(Array.from(local.pages.values()).concat(Array.from(local.byB.values())));
        for (const P of pages) for (const W of P.all) for (const k of ['data', 'conf']) if (isObj(W.parts[k].val)) learn(W.parts[k].val.b21pics);
        // (base: the ledger as this round read it. A window deleted here has just left it, and may come back in this round)
        for (const M of Object.values(ledger0.mine).concat(Object.values(ledger0.base || {}))) for (const mw of Object.values(M.w || {})) for (const E of [mw.p.data, mw.p.conf]) {
          for (const x of E ? [E].concat(E.pending || []) : []) { learn(isObj(x.val) && x.val.b21pics); learn(x.pics); }   // (E.val: what a merge wrote, which an old tab may have written over)
        }
        for (const W of local.pages.get(PIN_UID).all) if (isImage(W.wid) && isObj(W.parts.data.val)) learn({ [W.wid.slice(IMAGES.length + 1)]: W.parts.data.val.src });
        learn(more);
      };
      // The images a content lacks that are here: { id: data URL }. learn: those a content that came carries.
      const find = val => { const out = {}; for (const id of lacks(val)) { if (!pool) fillPool(); if (pool.has(id)) out[id] = pool.get(id); } return out; };
      return { find, learn: val => { if (isObj(val) && isObj(val.b21pics)) { if (!pool) fillPool(); learn(val.b21pics); } } };
    }
    // A content's version in a folder also has bh, its fingerprint without its images, and pics, how many it carries. A
    // device from Chrome has the same content without the photos: never a clash, and the one with more of them is it
    // (joinVers). None where a picture that isn't one of those is only named: only the whole content's says.
    const bareOf = (val, h, H) => (H.bare || !isObj(val) ? {} : { bh: !('b21pics' in val) ? h : (refsIn(bare(val)) || ['']).length ? null : hj(bare(val)), pics: isObj(val.b21pics) ? Object.keys(val.b21pics).length : 0 });
    // A part's fingerprint. A rect counts at scale 1, in whole px: rescaling a page doesn't move its windows. (H.bare: in
    // Chrome, a content's is without its images. The two kinds never meet: the ledger is turned, see rekey, and so is a file.)
    function partH(part, val, scale, H) {
      if ((part === 'data' || part === 'conf') && H && H.bare) return hj(bare(val));
      if (part === 'exists') return val ? '1' : '0';
      if (part === 'photo') return val || '-';
      if (part === 'rect') { const r = H.scaleRect(val.rect, scale); return hj([Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h), val.maximized ? 1 : 0]); }
      return hj(val);
    }
    // A place at scale 1, unrounded (the ledger keeps it beside a place's version, s1): rescaling a page converts every
    // place with rounding, so one in a hundred or so lands on another whole px. Within NEAR_PX of the version's, it is
    // the same place.
    const NEAR_PX = 0.5;
    const s1Of = (val, scale, H) => { const r = H.scaleRect(val.rect, scale); return [r.x, r.y, r.w, r.h, val.maximized ? 1 : 0]; };
    const nearS1 = (a, b) => Array.isArray(a) && a.length === 5 && a[4] === b[4] && [0, 1, 2, 3].every(i => Math.abs(a[i] - b[i]) < NEAR_PX);
    const normRect = r => { r = r && typeof r === 'object' ? r : {}; return { x: fin(r.x, 40), y: fin(r.y, 40), w: Math.max(20, fin(r.w, 400)), h: Math.max(50, fin(r.h, 340)) }; };
    const normLabel = c => (c && typeof c === 'object' && typeof c.wid === 'string' && WID_RE.test(c.wid) ? { wid: c.wid, from: String(c.from || '').slice(0, 40), name: String(c.name || '').slice(0, 60), at: fin(c.at, 0) } : null);
    // The languages a window can be in, and a window's saved one: 'es', 'ru' or 'uk', else null (English).
    const LANGS = ['en', 'es', 'ru', 'uk'];
    const normLang = v => (v === 'es' || v === 'ru' || v === 'uk' ? v : null);
    // A window's pin (a pin's wid), and a pin's name (1 to 40 characters, trimmed); else null.
    const normPin = v => (typeof v === 'string' && WID_RE.test(v) ? v : null);
    const normName = v => { const t = typeof v === 'string' ? v.trim() : ''; return t.length >= 1 && t.length <= 40 ? t : null; };
    function pageVals(v, H) {
      const bg = (v && v.background) || {}, scale = vscale(v && v.scale) || H.scale;
      return {
        name: v && typeof v.name === 'string' ? v.name.slice(0, 60) : MERGE_NAMES.page1,
        look: { color: H.bgColor(bg.color), pattern: typeof bg.pattern === 'string' && /^[a-z-]{1,24}$/.test(bg.pattern) ? bg.pattern : 'none' },
        size: { scale, shape: v && v.shape === 'free' ? 'free' : '16:9' },
        pos: fin(v && v.pos, null)
      };
    }
    const rootOf = wid => wid.split('~')[0].slice(0, 113);
    const sameLabel = (lb, wid, v) => !!lb && lb.wid === wid && lb.from === v.by && lb.at === v.t;
    const copyWid = (wid, v) => `${rootOf(wid)}~${hash53(`${wid}:${v.by}:${nOf(v)}`).slice(0, 6)}`;
    // A labelled copy's own key, which makes its versions (see plan's copies): "cp" and a hash of its wid, 14 characters.
    const copyBy = wid => ('cp' + hash53(wid)).padEnd(14, '0').slice(0, 14);
    // A deletion of a labelled copy here covers its making too, by the copy's key, whatever its counter: this device had
    // the copy, so it saw it made, though a ledger stamped again since (lost, with no file of its own) no longer names
    // that version. (Earlier releases read such a deletion the same way.)
    const madeOf = wid => (wid.includes('~') ? { [copyBy(wid)]: Number.MAX_SAFE_INTEGER } : {});
    // Content this device showed that lost a clash here, still pending (here: its copy is owed, by its author or a
    // fallback device): a deletion made here had seen it. Its version joins the deletion's cover, and for a page, so
    // does the making of its copy, by the copy's key: a copy made meanwhile on another device doesn't bring it back.
    const seenPend = mw => ((mw.p.data && mw.p.data.pending) || []).filter(q => q.here);
    // A window's identity on its page: <widget>@<createdAt>, then .2, .3... if that is taken.
    function newWid(widgetId, createdAt, taken) {
      const base = `${widgetId}@${fin(createdAt, 0)}`.slice(0, 110);
      let w = base;
      for (let k = 2; taken && taken.has(w); k++) w = `${base}.${k}`;
      return w;
    }
    // Saved windows of a widget whose work another took read as that one's: as 21Board starts (board.js, Numbers.tidy),
    // and in a file, a Board history version, or a pin (fromMoved). to: the widget they become. keep: they keep their
    // content and config, made the new widget's (movedData, movedConf), their language, copy label, and pin; without it
    // they keep none of them, and take the board's default widget language.
    //   21timer, the district's timer app: a Timer (2026.12.01-3).
    //   image, the Picture widget: a Player with the same picture, as its picture, and its fit (2026.12.01-12).
    const MOVED = { '21timer': { to: 'timer', keep: false }, image: { to: 'youtube-player', keep: true } };
    const isMoved = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(MOVED, id);
    // The wid a moved window (or pin) takes: its own, or <old id>@<createdAt> as winOf reads one with none (at: its
    // record's time, for one with no createdAt), with the old widget's id swapped for the new one's at the start and
    // .<old id> added at the end. Every device makes the same one, so two devices make one window, never two.
    const movedWid = (from, v, at) => {
      const w = v && typeof v.wid === 'string' && WID_RE.test(v.wid) ? v.wid : newWid(from, fin(v && v.createdAt, fin(at, 0)));
      return ((w.startsWith(from) ? MOVED[from].to + w.slice(from.length) : w) + '.' + from).slice(0, 120);
    };
    const timerWid = (v, at) => movedWid('21timer', v, at);
    // A Picture window's content as the Player's: { videoId: null, videoUrl: '', picture: { src, w, h, name, bytes },
    // history: [] }, or null for no picture. Its config: { fit }, or null. (The fields as they are: the Player checks
    // them, as Picture did. src may still be a picture's name in Photos or Board history: filled in later.)
    function movedData(from, d) {
      if (from !== 'image' || !d || typeof d !== 'object' || Array.isArray(d) || !d.src || (typeof d.src !== 'string' && (typeof d.src !== 'object' || Array.isArray(d.src)))) return null;
      const picture = {};
      for (const k of ['src', 'w', 'h', 'name', 'bytes']) if (d[k] !== undefined) picture[k] = d[k];
      return { videoId: null, videoUrl: '', picture, history: [] };
    }
    const movedConf = (from, c) => (from === 'image' && c && typeof c === 'object' && (c.fit === 'fill' || c.fit === 'whole') ? { fit: c.fit } : null);
    // When a window's content (part: 'data' or 'conf') was last changed: the time of the version the page's ledger
    // (mine: link:mine-<uid>'s value) has for it while its record (rec) is as the ledger saw it; else the record's own
    // time (changed here since, or no Board Sync). 0 for no record. A moved window's content keeps its time (see below).
    function changedAt(mine, wid, part, rec) {
      if (!rec) return 0;
      const mw = mine && mine.w && typeof wid === 'string' ? mine.w[wid] : null, E = mw && mw.p ? mw.p[part] : null;
      return E && Array.isArray(E.v) && (rec.rev === E.rev || rec.rev === E.applied) ? fin(E.v[2], fin(rec.updatedAt, 0)) : fin(rec.updatedAt, 0);
    }
    // A moved window that keeps its content (a Picture) becomes a new one on a page that already has it, by its wid:
    // Board Sync brought it back from a device on an older release. The later change wins (changedAt; the new window's
    // content, made at start, is as old as the change it came from). Its picture, or none, is the Player's if it was
    // changed later (the Player keeps its History), and its fit likewise (with the Player's other settings). old, cur:
    // { data, conf } records (or none) of the moved window and the new one, oldWid and newWid theirs. Returns { data,
    // conf }: { value, at } to write, at: the time of the change it carries, or null to leave it.
    function movedOnto(from, mine, oldWid, newWid, old, cur) {
      const out = { data: null, conf: null };
      if (!isMoved(from) || !MOVED[from].keep) return out;
      const at = (wid, part, r) => changedAt(mine, wid, part, r), val = r => (r ? r.value : null);
      if (old.data && at(oldWid, 'data', old.data) > at(newWid, 'data', cur.data)) {
        const was = val(cur.data), keep = { history: was && Array.isArray(was.history) ? was.history : [] };
        out.data = { value: Object.assign(movedData(from, val(old.data)) || { videoId: null, videoUrl: '' }, keep), at: at(oldWid, 'data', old.data) };
      }
      const c = old.conf ? movedConf(from, val(old.conf)) : null, cc = val(cur.conf);
      if (c && at(oldWid, 'conf', old.conf) > at(newWid, 'conf', cur.conf)) out.conf = { value: Object.assign(cc && typeof cc === 'object' && !Array.isArray(cc) ? Object.assign({}, cc) : {}, c), at: at(oldWid, 'conf', old.conf) };
      return out;
    }
    // Which device rings a Timer (TM2-10): the device named Smartboard or Chromebox while it's in the folder (its file there, not
    // unlinked or missing), else the one where Start was tapped. ringer: the smartboard's key, from this device's name
    // (label) and the ledger's other devices (sync.peers), or null. ringsHere: whether this device rings a Timer started on
    // startedOn, from { device, smartboard } (null without Board Sync: every device does; a Timer with no startedOn, from
    // before, too). The Timer has the same rule (widgets/timer/index.html, ringsHere).
    const smartboard = n => /smart ?board|chrome ?box/i.test(String(n || ''));   // (a Chromebox runs a smartboard)
    const ringer = (peers, me, label) => (smartboard(label) ? me
      : Object.keys(peers || {}).sort().find(d => d !== me && DEV_RE.test(d) && peers[d] && smartboard(peers[d].name) && !peers[d].left && !peers[d].missingSince) || null);
    const ringsHere = (r, startedOn) => !r || !r.device || (r.smartboard ? r.smartboard === r.device : !startedOn || startedOn === r.device);
    // A running Task Timer kept as a copy is paused, the same way on every device, so a copy never rings a second alarm.
    const pauseTask = (v, t) => (v && typeof v === 'object' && v.running && typeof v.endsAt === 'number' ? Object.assign({}, v, { running: false, secondsLeft: Math.max(0, Math.ceil((v.endsAt - t) / 1000)), endsAt: null, alarm: false }) : v);
    // Mini Browser: the website open is the later change's, and its bookmarks are typed. So where two versions clash, the
    // later one stays, and the others' bookmarks it lacks join the end of its list, up to 60 (the most a window holds,
    // widgets/mini-browser/engine.js, whose pageKey this is too). Every device works out the same list, ids and all. A
    // bookmark one device deleted meanwhile may come back. Returns null when there's nothing to add.
    const joins = widgetId => widgetId === 'mini-browser', MAX_MARKS = 60;
    const linkKey = url => { try { const u = new URL(url); return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search + u.hash; } catch (e) { return String(url); } };
    function joinMarks(val, others) {
      const marksOf = v => (v && typeof v === 'object' && Array.isArray(v.bookmarks) ? v.bookmarks : []).filter(m => m && typeof m === 'object' && typeof m.url === 'string');
      const out = marksOf(val).slice(), n = out.length, links = new Set(out.map(m => linkKey(m.url))), ids = new Set(out.map(m => m.id));
      for (const m of [].concat(...others.map(marksOf))) {
        if (out.length >= MAX_MARKS || links.has(linkKey(m.url))) continue;
        let id = String(m.id || 'x').slice(0, 30);
        while (ids.has(id)) id += 'x';   // (another website under the same id: its link was changed on one device)
        links.add(linkKey(m.url)); ids.add(id); out.push(Object.assign({}, m, { id }));
      }
      if (out.length <= n) return null;
      // (with the images the bookmarks joined in show, each once, as the SDK writes them)
      const has = [val].concat(others).map(v => (v && isObj(v.b21pics) ? v.b21pics : {})), pics = {};
      for (const id of Array.from(new Set(out.map(m => (/^img:[0-9a-f]{24}$/.test(m.emoji) ? m.emoji.slice(4) : '')))).filter(Boolean).sort()) { const from = has.find(p => p[id]); if (from) pics[id] = from[id]; }
      const next = Object.assign({}, val, { bookmarks: out });
      delete next.b21pics;
      return Object.keys(pics).length ? Object.assign(next, { b21pics: pics }) : next;
    }

    // ---- pictures in windows' content: a device file names each one by its file in the folder's Photos (Link.putPics)
    // instead of holding it. A picture is a string in a top-level field of a window's content, or one field down in an
    // object there (the Player's picture.src), that is a base64 data: URL of a PNG, JPEG, GIF, WebP or AVIF, of 32,768
    // characters or more (as Board history keeps them once) and under 16e6, whose first bytes are that type, written as
    // an encoder writes it: the data URL made again from the file's bytes is then this very string. A PDF the same way
    // (the Player's pdf.src: data:application/pdf, starting %PDF-), as <hash>.pdf. Anything else stays in the file. See
    // docs/DATA-FORMAT.md, "A device file". (A device from before PDFs skips a window naming a .pdf, and deletes none.)
    // The teacher's own images go there whatever their size: those in a content's b21pics, and Mine's (slim's small).
    const PIC_MIN = 32768, PIC_MAX = 16e6, PIC_HEAD = /^data:(?:image\/(png|jpeg|gif|webp|avif)|application\/(pdf));base64,/, B64 = /^[A-Za-z0-9+/]*={0,2}$/;
    const PIC_FILE_RE = /^[0-9a-f]{32}\.(jpg|png|webp|gif|avif|pdf)$/, PIC_EXT = { jpeg: 'jpg', png: 'png', gif: 'gif', webp: 'webp', avif: 'avif', pdf: 'pdf' };
    // A picture's type by its first bytes ('png', 'jpeg', 'gif', 'webp' or 'avif'), 'pdf', or '' (as the Player's kindOf).
    function sniff(b) {
      if (!b || b.length < 12) return '';
      const t4 = i => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
      if (t4(0) === '%PDF' && b[4] === 0x2d) return 'pdf';
      if (b[0] === 0x89 && t4(1) === 'PNG\r' && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
      if (t4(0) === 'GIF8' && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'gif';
      if (t4(0) === 'RIFF' && t4(8) === 'WEBP') return 'webp';
      if (t4(4) === 'ftyp') {   // (an ISO media file: AVIF by its brands, not HEIC)
        const end = Math.min(b.length, (b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) >>> 0);
        for (let i = 8; i + 4 <= Math.max(12, end); i += 4) if (i !== 12 && (t4(i) === 'avif' || t4(i) === 'avis')) return 'avif';
      }
      return '';
    }
    // The type of a picture that goes to Photos, or ''.
    function picType(s, min = PIC_MIN) {
      if (typeof s !== 'string' || s.length < min || s.length >= PIC_MAX) return '';
      const m = PIC_HEAD.exec(s.slice(0, 32)), type = m && (m[1] || m[2]);
      if (!m) return '';
      const body = s.slice(m[0].length), last = body.slice(-4);
      if (body.length % 4 || !B64.test(body)) return '';
      try {
        if (sniff(Uint8Array.from(atob(body.slice(0, 128)), c => c.charCodeAt(0))) !== type || btoa(atob(last)) !== last) return '';
      } catch (e) { return ''; }
      return type;
    }
    // In a file, { "b21photo": "<SHA-256>.<ext>" } stands for a picture. refsIn: the files a content names, or null if one
    // of its fields is such an object but not exactly that. (A content's top-level fields, and the fields of an object
    // in one: see above.)
    const isRef = v => !!v && typeof v === 'object' && !Array.isArray(v) && 'b21photo' in v;
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    function refsIn(val, deep = true) {
      const out = [];
      if (!isObj(val)) return out;
      for (const v of Object.values(val)) {
        if (!isRef(v)) {
          if (!deep || !isObj(v)) continue;
          const r = refsIn(v, false);
          if (!r) return null;
          out.push(...r);
          continue;
        }
        if (Object.keys(v).length !== 1 || typeof v.b21photo !== 'string' || !PIC_FILE_RE.test(v.b21photo)) return null;
        out.push(v.b21photo);
      }
      return out;
    }
    // A content with each picture named (pic(s): its file in Photos, or '' for one that stays): {val, files}, or null if
    // it has none. small: every picture in it, whatever its size (one of Mine's, or b21pics, whose pictures are images the
    // widget's emoji picks brought). pic is told so.
    function slim(val, pic, deep = true, small = false) {
      if (!isObj(val)) return null;
      let out = null;
      const files = [];
      for (const [k, v] of Object.entries(val)) {
        const sub = deep && isObj(v) && !isRef(v) ? slim(v, pic, false, small || k === 'b21pics') : null;
        const f = !sub && typeof v === 'string' && (v.length >= PIC_MIN || (small && v.startsWith('data:'))) ? pic(v, small) : '';
        if (!sub && !f) continue;
        out = out || Object.assign({}, val);
        if (sub) { out[k] = sub.val; files.push(...sub.files); } else { out[k] = { b21photo: f }; files.push(f); }
      }
      return out ? { val: out, files } : null;
    }
    // The content again, its pictures put back from pics ({file: data URL}); undefined while one isn't there.
    function fill(val, pics, deep = true) {
      const files = refsIn(val, deep);
      if (!files) return undefined;
      if (!files.length) return val;
      const out = Object.assign({}, val);
      for (const [k, v] of Object.entries(val)) {
        if (!isRef(v)) {
          if (!deep || !isObj(v)) continue;
          const f = fill(v, pics, false);
          if (f === undefined) return undefined;
          out[k] = f;
          continue;
        }
        const d = pics && pics[v.b21photo];
        if (typeof d !== 'string') return undefined;
        out[k] = d;
      }
      return out;
    }

    // ---- the ledger in memory: { sync: link:sync's value, mine: { uid: link:mine-<uid>'s value } }. A change copies the
    // page's record (base: as it was stored), so records() can tell what to write.
    function ledger(sync, mines) {
      const mine = {};
      for (const m of mines || []) if (m && typeof m.uid === 'string') mine[m.uid] = m;
      return { sync: Object.assign({ v: 1 }, sync || {}), mine, base: Object.assign({}, mine) };
    }
    const own = l => ({ sync: Object.assign({}, l.sync), mine: Object.assign({}, l.mine), base: l.base || Object.assign({}, l.mine) });
    function records(l) {
      const put = [], del = [];
      for (const [uid, m] of Object.entries(l.mine)) if (m !== l.base[uid]) put.push({ key: mineKey(uid), value: m });
      for (const uid of Object.keys(l.base)) if (!l.mine[uid]) del.push(mineKey(uid));
      return { put, del };
    }
    const newMine = (uid, b) => ({ uid, b, p: {}, w: {}, hist: { at: 0, local: false }, quiet: null, gone: null, wgone: {} });
    // A page's fingerprint: whether it changed here since.
    // (WIN_BACK: a language chosen on a page held here doesn't bring it back, and the fingerprints are 2026.11.27-1's)
    // (H2: its content's fingerprints of the other kind, see rekey)
    const backH = (W, H2) => WIN_BACK.map(k => (H2 && (k === 'data' || k === 'conf') ? partH(k, W.parts[k].val, 1, H2) : W.parts[k].h));
    const keepH = (P, H2) => hash53(JSON.stringify([PAGE_PARTS.map(k => P.parts[k].h), sortBy(Array.from(P.wins.values()), W => W.wid).map(W => [W.wid].concat(backH(W, H2)))]));
    const winH = (W, H2) => hash53(JSON.stringify(backH(W, H2)));
    const cloneMine = m => Object.assign({}, m, { p: Object.assign({}, m.p), w: Object.assign({}, m.w), wgone: Object.assign({}, m.wgone || {}), hist: Object.assign({}, m.hist || { at: 0, local: false }) });

    // ---- between Chrome and a folder. A ledger's fingerprints of contents and settings are all of one kind: in Chrome without
    // the images they carry (link:sync.bare), in a folder with them. A device that moves turns them once, at its first round
    // there, before anything is compared. (local: this device's board, read for where it is now.)
    //   Chrome to a folder with another board: the ledger starts anew (Link.decide), with nothing to turn.
    //   Chrome to a folder with the same board: each content keeps its version, and its fingerprint is now of all it has here.
    //     A device in the folder has the same version with its photos: the one content, see bareOf. The one here takes them.
    //   A folder to Chrome, after Unlink: each keeps its version, and its images stop counting.
    // A content changed here since the last round keeps a fingerprint that isn't its own, so it's still found as a change.
    function rekey(ledger0, local) {
      const L = own(ledger0), H = local.H, H2 = Object.assign({}, H, { bare: !H.bare });
      for (const [uid, M0] of Object.entries(L.mine)) {
        const P = local.pages.get(uid), M = L.mine[uid] = cloneMine(M0);
        if (P && M.keep && M.keep === keepH(P, H2)) M.keep = keepH(P);
        if (P && M.keepW) { M.keepW = Object.assign({}, M.keepW); for (const [wid, h] of Object.entries(M.keepW)) if (P.wins.has(wid) && h === winH(P.wins.get(wid), H2)) M.keepW[wid] = winH(P.wins.get(wid)); }
        for (const [wid, mw0] of Object.entries(M.w)) {
          const W = P && P.wins.get(wid), mw = M.w[wid] = Object.assign({}, mw0, { p: Object.assign({}, mw0.p) });
          for (const k of ['data', 'conf']) {
            const E = mw.p[k];
            if (!E) continue;
            const e = mw.p[k] = Object.assign({}, E), is = v => v !== undefined && partH(k, v, 1, H2) === E.h;
            if (W && !W.parts[k].skipped && is(W.parts[k].val)) e.h = W.parts[k].h; else if (is(E.val)) e.h = partH(k, E.val, 1, H);
            // (one waiting for its copy: in Chrome no picture is on its way, so its images are only the ones here)
            if (E.pending) e.pending = E.pending.map(q => { const val = H.bare && isObj(q.val) && (refsIn(q.val.b21pics, false) || ['']).length ? bare(q.val) : q.val; return (refsIn(val) || ['']).length ? q : Object.assign({}, q, { val, h: partH(k, val, 1, H) }); });
          }
        }
      }
      L.sync = Object.assign({}, L.sync);
      if (H.bare) L.sync.bare = true; else delete L.sync.bare;
      return L;
    }

    // settings, changed as set operations, so a tab with an old copy can't write its old lists over a merge's.
    // patch: { set: {key: value}, drop: [key], gone: [['add', b, at] | ['remove', b]], order: { b: [pos, uid] }, lastBoard }
    function patchSettings(stored, patch) {
      const s = Object.assign({}, stored || {});
      if (!patch) return s;
      if (patch.set) Object.assign(s, patch.set);
      for (const k of patch.drop || []) delete s[k];
      if (patch.gone && patch.gone.length) {
        const gone = (Array.isArray(s.deletedBoards) ? s.deletedBoards : []).map(Number), at = Object.assign({}, s.deletedAt);
        for (const [op, b, t] of patch.gone) {
          if (op === 'add') { if (!gone.includes(b)) gone.push(b); at[b] = t; } else { const i = gone.indexOf(b); if (i >= 0) gone.splice(i, 1); }
        }
        for (const k of Object.keys(at)) if (!gone.includes(+k)) delete at[k];
        s.deletedBoards = gone; s.deletedAt = at;
      }
      if (patch.order) {
        // the pages in board order, (pos, uid), with any this patch doesn't know (another tab's new page) after them
        const gone = new Set((Array.isArray(s.deletedBoards) ? s.deletedBoards : []).map(Number));
        const known = Object.keys(patch.order).map(Number).filter(b => !gone.has(b));
        const rest = (Array.isArray(s.boards) ? s.boards : []).map(Number).filter(b => !gone.has(b) && !(b in patch.order));
        s.boards = known.sort((a, b) => { const x = patch.order[a], y = patch.order[b]; return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : a - b); }).concat(rest);
      } else if (patch.gone && patch.gone.length && Array.isArray(s.boards)) {
        const gone = new Set(s.deletedBoards);
        s.boards = s.boards.filter(b => !gone.has(+b));
      }
      if (patch.lastBoard) s.lastBoard = Math.max(fin(+s.lastBoard, 1), patch.lastBoard);
      return s;
    }
    // Two patches waiting together (Writer): the later's keys win, set operations run in order.
    const joinPatches = (a, b) => ({ set: Object.assign({}, a && a.set, b && b.set), drop: Array.from(new Set(((a && a.drop) || []).concat((b && b.drop) || []))), gone: ((a && a.gone) || []).concat((b && b.gone) || []),
      order: (b && b.order) || (a && a.order) || undefined, lastBoard: Math.max((a && a.lastBoard) || 0, (b && b.lastBoard) || 0) || undefined });

    // ---- read: the records of this device (with rev, updatedAt, base, m, u) → its board as parts, by page uid and wid
    function read(recs, o = {}) {
      const H = helpers(o), st = o.settings || {}, now = fin(o.now, 0), undoMs = fin(o.undoMs, DEF.undoMs);
      const blankAny = st.welcome === 'open' || st.welcome === 'synced' || st.welcome === 'seeded';   // (a new board's welcome: see the placeholder below)
      const goneB = new Set((Array.isArray(st.deletedBoards) ? st.deletedBoards : []).map(Number)), at = st.deletedAt || {};
      const skipped = new Set(o.skipped || []), holdB = new Set(Array.from(o.holdPages || [], String));   // (page ids: a list or a Set)
      const boards = new Map(), revs = new Map(), byKey = new Map();
      const slot = b => { if (!boards.has(b)) boards.set(b, { rec: null, inst: new Map(), data: new Map(), conf: new Map(), media: {} }); return boards.get(b); };
      const pinSlot = { inst: new Map(), data: new Map(), conf: new Map() };   // (the pins: pin:, pdata:, pconf:)
      for (const r of recs || []) {
        if (!r || typeof r.key !== 'string') continue;
        revs.set(r.key, fin(r.rev, 0)); byKey.set(r.key, r);
        const p = r.key.split(':');
        if ((p[0] === 'pin' || p[0] === 'pdata' || p[0] === 'pconf') && p.length === 3) { pinSlot[{ pin: 'inst', pdata: 'data', pconf: 'conf' }[p[0]]].set(`${p[1]}:${p[2]}`, r); continue; }
        const b = +p[1];
        if (!(b > 0)) continue;
        if (p[0] === 'board' && p.length === 2) slot(b).rec = r;
        else if (p[0] === 'media' && p.length === 3) slot(b).media[p[2]] = r;
        else if ((p[0] === 'inst' || p[0] === 'data' || p[0] === 'conf') && p.length === 4) slot(b)[p[0]].set(`${p[2]}:${p[3]}`, r);
      }
      const local = { H, pages: new Map(), byB: new Map(), nouid: [], settings: st, revs, recs: byKey, skipped, now, fixes: [], style: {} };
      // The theme, accent and text style, and when each was chosen here (themeAt, accentAt, lettersAt: see
      // updateSettings; for one chosen before it synced, the settings record's own time). chosen: someone picked it on
      // this device (not only the default, or a value from before 2026.11.16-4, or a text style from before 2026.11.17-2)
      const sr = byKey.get('settings'), sAt = sr ? fin(sr.updatedAt, now) : now;
      for (const k of STYLE_PARTS) {
        const val = styleOk(k, st[k], H) ? st[k] : STYLE_DEF[k], t = fin(st[k + 'At'], null);
        local.style[k] = { val, h: hj(val), at: t === null ? sAt : t, chosen: t !== null };
      }
      const lp = (key, val, h, rec, x) => Object.assign({ key, val, h, rev: rec ? fin(rec.rev, 0) : 0, at: rec ? fin(rec.updatedAt, null) : null,
        base: rec && typeof rec.base === 'number' ? rec.base : undefined, u: !!(rec && rec.u), m: !!(rec && rec.m), mv: (rec && rec.mv) || 0, skipped: skipped.has(key) }, x);
      // (o.hcache, a Map the caller keeps between rounds: a record's fingerprints are worked out again only when its revision
      // changes. A content's in Chrome has a name of its own there, so one is never read as the other kind.)
      const cache = o.hcache instanceof Map ? o.hcache : null, seen = cache ? new Set() : null;
      const hOf = (rec, tag, f) => {
        if (!cache || !rec || rec.masked) return f();
        const k = `${rec.key}#${tag}`, c = cache.get(k);
        seen.add(k);
        if (c && c.rev === rec.rev) return c.h;
        const h = f();
        cache.set(k, { rev: rec.rev, h });
        return h;
      };
      // A window (or a pin, on the pins' page): its parts from its records.
      const winOf = (P, ik, ir, dr, cr) => {
        const iv = ir.value && typeof ir.value === 'object' ? ir.value : {}, [widgetId, nStr] = ik.split(':');
        const W = { wid: typeof iv.wid === 'string' && WID_RE.test(iv.wid) ? iv.wid : null, ikey: ik, widgetId, n: +nStr, createdAt: fin(iv.createdAt, fin(ir.updatedAt, 0)),
          z: fin(iv.z, 1), inst: iv, keys: { inst: keyOf('inst', P.b, ik), data: keyOf('data', P.b, ik), conf: keyOf('conf', P.b, ik) }, parts: {} };
        const rv = { rect: normRect(iv.rect), maximized: !!iv.maximized }, label = normLabel(iv.copyOf);
        W.parts.rect = lp(W.keys.inst, rv, hOf(ir, `rect@${P.scale}`, () => partH('rect', rv, P.scale, H)), ir);
        W.parts.open = lp(W.keys.inst, !!iv.open, iv.open ? TRUE_H : FALSE_H, ir);
        W.parts.label = lp(W.keys.inst, label, label ? hOf(ir, 'label', () => hj(label)) : NULL_H, ir);
        const lang = normLang(iv.language);
        W.parts.language = lp(W.keys.inst, lang, lang ? hOf(ir, 'language', () => hj(lang)) : NULL_H, ir);
        // (a page window's pin, a pin's name. A pin explicitly null, as the window menu's Unpin writes it, was chosen: a
        // window pinned and unpinned between two rounds still gets a version of it, see stamp)
        const pin = P.pins ? null : normPin(iv.pin), name = P.pins ? normName(iv.name) : null;
        W.parts.pin = lp(W.keys.inst, pin, pin ? hOf(ir, 'pin', () => hj(pin)) : NULL_H, ir, !P.pins && iv.pin === null ? { was: true } : {});
        W.parts.name = lp(W.keys.inst, name, name ? hOf(ir, 'name', () => hj(name)) : NULL_H, ir);
        for (const [kind, r] of [['data', dr], ['conf', cr]]) {
          const val = r && r.value !== undefined ? r.value : null;
          W.parts[kind] = lp(W.keys[kind], val, val === null ? NULL_H : hOf(r, H.bare ? kind + ' bare' : kind, () => partH(kind, val, 1, H)), r, !r && ir.mv === 1 ? { mv: 1 } : null);   // (an image a move put in Mine has no settings: that's the move's too)
          // (in Chrome with a live device, its fingerprint with its images too, worked out once: see encode's whole)
          if (H.bare && kind === 'data' && isObj(val) && 'b21pics' in val) { if (o.whole) W.parts.data.whole = hOf(r, kind, () => hj(val)); else if (seen) seen.add(`${r.key}#${kind}`); }
        }
        return W;
      };
      const index = P => { const taken = new Set(); for (const W of P.all) if (W.wid && !taken.has(W.wid)) { taken.add(W.wid); P.wins.set(W.wid, W); } };
      // The pins' page: always there, at scale 1, never held or gone; its page parts are constants, never stamped or
      // written. A placeholder while it has no pins: an empty one is never stamped into a ledger that hasn't got it.
      {
        const P = { uid: PIN_UID, b: PIN_B, key: null, rec: { rev: 0 }, value: {}, scale: 1, held: false, gone: false, pins: true, parts: {}, wins: new Map(), all: [] };
        const K = (val, h, x) => lp(null, val, h, null, Object.assign({ skipped: true }, x));
        const look = { color: null, pattern: 'none' }, size = { scale: 1, shape: '16:9' };
        P.parts = { name: K(MERGE_NAMES.pinned, hj(MERGE_NAMES.pinned)), look: K(look, hj(look)), size: K(size, hj(size)), pos: K(0, hj(0)), photo: K(null, '-', { media: null }), photoLook: K(null, NULL_H) };
        for (const [ik, ir] of Array.from(pinSlot.inst).sort((a, c) => (a[0] < c[0] ? -1 : 1))) P.all.push(winOf(P, ik, ir, pinSlot.data.get(ik), pinSlot.conf.get(ik)));
        P.placeholder = !P.all.length;
        index(P);
        local.pages.set(PIN_UID, P);
      }
      for (const b of Array.from(boards.keys()).sort((x, y) => x - y)) {
        const x = boards.get(b);
        if (!x.rec) continue;
        const v = x.rec.value && typeof x.rec.value === 'object' ? x.rec.value : {}, pv = pageVals(v, H);
        const age = now - fin(+at[b], 0), held = holdB.has(String(b)) || (goneB.has(b) && age >= 0 && age < undoMs);   // (a clock set back: not held for hours)
        // (a page record whose uid is the pins' page's counts as having none)
        const P = { uid: typeof v.uid === 'string' && H.UID_RE.test(v.uid) && v.uid !== PIN_UID ? v.uid : null, b, key: `board:${b}`, rec: x.rec, value: v, scale: pv.size.scale,
          held, gone: goneB.has(b) && !held, parts: {}, wins: new Map(), all: [] };
        for (const k of ['name', 'look', 'size', 'pos']) P.parts[k] = lp(P.key, pv[k], hOf(x.rec, k, () => hj(pv[k])), x.rec);
        const ph = x.media.background, pl = x.media['background-look'];
        const media = ph && ph.value && typeof ph.value === 'object' && ph.value.w > 0 ? ph.value : null, pkey = media ? H.photoKeyOf(media) : null;
        P.parts.photo = lp(`media:${b}:background`, pkey, pkey || '-', ph, { media });
        const look = pl ? H.look(pl.value) : null;
        P.parts.photoLook = lp(`media:${b}:background-look`, look, pl ? hOf(pl, 'look', () => hj(look)) : NULL_H, pl);
        for (const [ik, ir] of Array.from(x.inst).sort((a, c) => (a[0] < c[0] ? -1 : 1))) P.all.push(winOf(P, ik, ir, x.data.get(ik), x.conf.get(ik)));
        // The untouched first page of a new or erased device: never synced (it would be added to every board that joins).
        // "Page 1", or "My Board" on a device set up before 2026.11.18-12. While its welcome is open, or a folder was linked
        // from it, a Size, shape, or background chosen there doesn't count: the folder's board still comes in whole.
        P.placeholder = (pv.name === MERGE_NAMES.page1 || pv.name === 'My Board') && (blankAny || (pv.look.color === null && pv.look.pattern === 'none' && pv.size.scale === H.scale && pv.size.shape === '16:9')) && !pkey &&
          !P.all.some(W => W.parts.open.val || W.parts.data.val !== null || W.parts.conf.val !== null || W.parts.data.skipped || W.parts.conf.skipped);
        index(P);
        // (Import › Replace all pages puts new pages in place of the old ones with their uids, and the old ones wait for
        // their Undo: the page shown is the one that stands for its uid)
        const was = P.uid && local.pages.get(P.uid);
        if (!P.uid) local.nouid.push(P);
        else if (!was || ((was.held || was.gone) && !P.held && !P.gone)) local.pages.set(P.uid, P);
        local.byB.set(b, P);
      }
      if (cache) for (const k of Array.from(cache.keys())) if (!seen.has(k)) cache.delete(k);
      return local;
    }

    // ---- stamp: local changes since the ledger (from any tab, any code path) become versions. Mutates local with
    // its fixes (ids, places), which are written in the round's transaction (fixes; plan's writes include them).
    function stamp(ledger0, local, o = {}) {
      const L = own(ledger0), H = local.H, dev = o.dev, now = fin(o.now, 0), first = !!o.first;
      const fix = new Map();   // record key -> its new value (null: deleted)
      const fixVal = key => (fix.has(key) ? fix.get(key) : (local.recs.get(key) ? clone(local.recs.get(key).value) : null));
      const fixRev = key => Math.max((local.revs.get(key) || 0) + 1, now);
      // (o.only: only that page is stamped (a take, with the pins' page: every pin joins the new board). The theme,
      // accent and text style, and every other page, stay as the ledger has them.)
      const only = o.only || null, mine = uid => !only || uid === only;
      let sp = null;
      // 1. fixes: a page without uid or pos, a window without wid or with another's
      if (!only) {
        for (const P of local.nouid) {
          P.uid = `${dev}-${P.b}-${fin(P.rec.rev, 0).toString(36)}`.slice(0, 64);
          fix.set(P.key, Object.assign(fixVal(P.key) || {}, { uid: P.uid }));
          if (!local.pages.has(P.uid)) local.pages.set(P.uid, P);
        }
        local.nouid = [];
      }
      const live = only ? [] : Array.from(local.pages.values()).filter(P => !P.gone && !P.held && !P.pins);
      const order = (Array.isArray(local.settings.boards) ? local.settings.boards : []).map(Number).filter(b => live.some(P => P.b === b));
      live.filter(P => !order.includes(P.b)).forEach(P => order.push(P.b));
      for (const P of live) {
        if (P.parts.pos.val !== null) continue;
        const pos = order.indexOf(P.b) + 1;
        fix.set(P.key, Object.assign(fixVal(P.key) || {}, { pos }));
        Object.assign(P.parts.pos, { val: pos, h: hj(pos) });
      }
      for (const P of local.pages.values()) {
        if (!mine(P.uid)) continue;
        const taken = new Set(P.wins.keys());
        for (const W of P.all) {
          if (W.wid && P.wins.get(W.wid) === W) continue;
          W.wid = newWid(W.widgetId, W.createdAt, taken);
          taken.add(W.wid); P.wins.set(W.wid, W);
          fix.set(W.keys.inst, Object.assign(fixVal(W.keys.inst) || {}, { wid: W.wid }));
        }
      }
      // the order's safety net: settings.boards is only a cache of (pos, uid)
      const byPos = sortBy(live, P => P.parts.pos.val).sort((a, c) => a.parts.pos.val - c.parts.pos.val || (a.uid < c.uid ? -1 : a.uid > c.uid ? 1 : 0)).map(P => P.b);
      if (!only && !sameJSON(order, byPos)) { sp = { order: {} }; for (const P of live) sp.order[P.b] = [P.parts.pos.val, P.uid]; }

      // 2. what changed, found first (n is the newest edit time among them), then made into versions
      const items = [];
      let maxAt = 0;
      const note = at => { if (typeof at === 'number' && at > maxAt) maxAt = at; };
      const nv = (base, at, u) => n => arr({ by: dev, vv: vjoin(base || {}, { [dev]: n }), t: fin(at, now), u: !!u });
      // (an image a move put in Mine: the same version on every device, so deleting it there covers one made here meanwhile)
      const newV = (P, base, at, u) => (P.mv === 1 && !base ? () => arr({ by: MOVE, vv: { [MOVE]: 1 }, t: fin(at, now) }) : nv(base, at, u));
      const cloned = new Set();
      const mineOf = (uid, b) => { const m = cloned.has(uid) ? L.mine[uid] : L.mine[uid] ? cloneMine(L.mine[uid]) : newMine(uid, b); L.mine[uid] = m; cloned.add(uid); return m; };
      const touched = new Set();
      // A part: its ledger entry E (or none) against the record's P. set(E') puts the new entry.
      const part = (M, E, P, cover, set) => {
        if (!P || P.skipped) return;
        if (E && E.hold) {   // waiting for a photo that hasn't arrived: only a change made here counts
          if (P.h === E.h) return;
          note(P.at); items.push(n => { set({ h: P.h, v: nv(E.seen ? E.seen[1] : {}, P.at, P.u)(n), rev: P.rev }); touched.add(M); });
          return;
        }
        // Rule 1: a window's English, never chosen here, gets no version (an updated device, or a window never given a
        // language): only its fingerprint is noted, and a language chosen elsewhere applies. One chosen here has one, and
        // so does English chosen after one (its entry then has a version).
        // (The same for a window's pin and a pin's name: a window that never showed a pin stamps none. One unpinned before a
        // round, its pin written as null (was), gets a version.)
        if (NULL_PARTS.includes(P.part) && P.val === null && !P.was && (!E || !E.v)) { if (!E || E.h !== NULL_H || E.rev !== P.rev) set({ h: NULL_H, rev: P.rev }); return; }
        if (!E || !E.v) { note(P.at); items.push(n => { set(withS1({ h: P.h, v: newV(P, cover, P.at, P.u)(n), rev: P.rev }, P)); touched.add(M); }); return; }
        // (its old photos moved, and nothing else: see MOVE)
        if (P.mv && [].concat(P.mv).includes(E.h)) { set(clean({ h: P.h, v: [E.v[0], sortVV(Object.assign({}, E.v[1], { [MOVE]: (E.v[1][MOVE] || 0) + 1 }))].concat(E.v.slice(2)), rev: P.rev, pending: E.pending })); return; }
        // (a place within NEAR_PX of the version's, at scale 1: the same place, rounded another way after a rescale here)
        const near = P.part === 'rect' && E.s1 && E.h !== P.h && E.lh !== P.h && nearS1(E.s1, s1Of(P.val, P.page.scale, H));
        if (E.h === P.h || (E.lh && E.lh === P.h) || near) {   // (lh: the same place, written at this page's scale by a merge, or rescaled here)
          const E1 = near ? Object.assign({}, E, { lh: P.h }) : E;
          // (still as the merge wrote it, or written again with its value by a tab that hadn't seen it, or by a later merge
          // that wrote another part of the record: what the merge noted stays, so a change another tab queued before the
          // merge, written only now, is still found to be one that never saw it)
          if (E.applied && (P.rev === E.applied || (typeof P.base === 'number' && P.base < E.applied) || (P.m && typeof P.base !== 'number'))) { if (E1.rev !== P.rev || E1 !== E) set(Object.assign({}, E1, { rev: P.rev })); return; }
          if (E1.rev !== P.rev || E.applied || E1 !== E) { const e = Object.assign({}, E1, { rev: P.rev }); for (const k of ['applied', 'prevH', 'prevHs', 'prevV', 'prevSc', 'val']) delete e[k]; set(e); }
          return;
        }
        // (a place 2026.11.27-1 noted at the page's old scale, as it put the merged scale back, and not written since by a
        // tab that hadn't seen it: the same place, not a move)
        if (P.part === 'rect' && !E.applied && E.s1 && M.p.size && M.p.size.applied && P.val.rect.w > 0 && (P.rev === E.rev || (typeof P.base === 'number' && P.base >= E.rev))) {
          const Sz = M.p.size, sc = Math.round(E.s1[2] / P.val.rect.w * 100) / 100, shape = P.page.parts.size.val.shape;
          const was = hj({ scale: sc, shape });
          if (sc !== P.page.scale && (was === Sz.prevH || (Sz.prevHs || []).includes(was)) && partH('rect', P.val, sc, H) === E.h) {
            set(Object.assign({}, E, { h: P.h, s1: s1Of(P.val, P.page.scale, H), rev: P.rev })); return;
          }
        }
        // (not the Undo of a merge, nor a record a merge deleted (rev 0) made again well after that: Board history's Put
        // back, say. Each is based on the revision before the deletion (Known after MergeUI.undo's applyRecord, or
        // Raced.gone), as a stale tab's save is, but was made after seeing it)
        if (E.applied && typeof P.base === 'number' && P.base < E.applied && P.rev !== E.applied && !P.u && !(!E.rev && P.rev - E.applied > DEF.remadeMs)) {
          // written by a tab that hadn't seen the merge's write (§3.4)
          // (only an old value carried along: the merged one is put back, by a merge write of its own, so that this tab's
          // next save, based on its own write, is still found to be one that never saw the merge)
          const ph = P.part === 'rect' && E.prevSc ? partH('rect', P.val, E.prevSc, H) : P.h;
          if ([P.h, ph].concat(P.mv || []).some(h => h === E.prevH || (E.prevHs || []).includes(h)) && 'val' in E) { restore(P, E.val, E.h); set(Object.assign({}, E, { rev: fixRev(P.key), applied: fixRev(P.key) })); return; }
          note(P.at);
          items.push(n => { set(withS1(clean({ h: P.h, v: nv(E.prevV ? E.prevV[1] : {}, P.at, P.u)(n), rev: P.rev, pending: (E.pending || []).concat('val' in E ? [{ v: E.v, val: E.val, h: E.h, here: 1 }] : []) }), P)); touched.add(M); });
          return;
        }
        note(P.at); items.push(n => { set(withS1(clean({ h: P.h, v: nv(E.v[1], P.at, P.u)(n), rev: P.rev, pending: E.pending }), P)); touched.add(M); });
      };
      const withS1 = (e, P) => (P.part === 'rect' ? Object.assign(e, { s1: s1Of(P.val, P.page.scale, H) }) : e);
      const clean = e => { if (!e.pending || !e.pending.length) delete e.pending; return e; };
      // A part's merged value put back in its record (a write that only carried the old one).
      const restore = (P, val, h) => {
        const v = fix.has(P.key) || local.recs.get(P.key) ? fixVal(P.key) : null, k = P.key.split(':')[0];
        let out = v;
        if (P === P.page.parts.name) out = Object.assign(v || {}, { name: val });
        else if (P === P.page.parts.look) out = Object.assign(v || {}, { background: clone(val) });
        else if (P === P.page.parts.size) out = Object.assign(v || {}, { scale: val.scale, shape: val.shape });
        else if (P === P.page.parts.pos) out = Object.assign(v || {}, { pos: val });
        else if ((k === 'inst' || k === 'pin') && P.part === 'rect') out = Object.assign(v || {}, { rect: clone(val.rect), maximized: !!val.maximized });
        else if ((k === 'inst' || k === 'pin') && P.part === 'open') out = Object.assign(v || {}, { open: !!val });
        else if ((k === 'inst' || k === 'pin') && P.part === 'label') out = Object.assign(v || {}, { copyOf: clone(val) });
        else if ((k === 'inst' || k === 'pin') && NULL_PARTS.includes(P.part)) { out = Object.assign(v || {}); if (val) out[P.part] = val; else if (P.part === 'pin') out.pin = null; else delete out[P.part]; }   // (language, pin, name)
        else out = clone(val);
        fix.set(P.key, out);
        P.val = clone(val); P.h = h; P.rev = fixRev(P.key);
        // (the page's scale put back: its windows' places are read at it again, or each would be taken for a move. One
        // that tab wrote too is in its coordinates: it stays where that tab showed it, converted to the scale put back.
        // A page's own parts are stamped before its windows.)
        if (P === P.page.parts.size && P.page.all && val.scale !== P.page.scale) {
          const was = P.page.scale, M0 = L.mine[P.page.uid];
          P.page.scale = val.scale;
          for (const W of P.page.all) {
            const R = W.parts.rect, E = M0 && W.wid && M0.w[W.wid] && M0.w[W.wid].p.rect;
            if (E && E.applied && typeof R.base === 'number' && R.base < E.applied && R.rev !== E.applied && !R.u) {
              const rect = H.scaleRect(R.val.rect, was / val.scale);
              fix.set(R.key, Object.assign(fixVal(R.key) || {}, { rect }));
              R.val = { rect, maximized: R.val.maximized };
            } else R.h = partH('rect', R.val, val.scale, H);
          }
        }
      };
      for (const P of local.pages.values()) {
        for (const k of PAGE_PARTS) P.parts[k].page = P;
        for (const W of P.all) for (const k of WIN_PARTS) { W.parts[k].page = P; W.parts[k].part = k; }
      }
      const seenPages = new Set();
      // (what a first round found deleted here: the folder's version is taken, from the other devices' files only; this
      // device's own file, merged in a first round, has its own older version of it, which mustn't come back as a clash)
      const dropped1 = new Set();
      // Windows in the ledger that are gone from their page: deleted here (a window tombstone, apart from the page's).
      const winsGone = (M, P) => {
        for (const wid of Object.keys(M.w)) {
          if (P.wins.has(wid)) continue;
          const mw = M.w[wid];
          if (first) { delete M.w[wid]; dropped1.add(`${P.uid} ${wid}`); continue; }   // (a first round deletes nothing: the folder's version is taken)
          note(now);
          items.push(n => {
            const cover = {}, made = madeOf(wid);
            // (and every change this device made to it before: one its entry no longer names, after the page came back
            // with another device's version, say, was still seen here)
            for (const k of WIN_PARTS) if (mw.p[k] && mw.p[k].v) cover[k] = vjoin(mw.p[k].v[1], Object.assign({ [dev]: n }, made));
            for (const q of seenPend(mw)) cover.data = vjoin(cover.data || {}, q.v[1]);
            M.wgone[wid] = { exists: nv(vjoin(mw.p.exists ? mw.p.exists.v[1] : {}, made), now)(n), cover, seq: null, seen: now };
            delete M.w[wid]; touched.add(M);
          });
        }
      };
      for (const P of Array.from(local.pages.values()).sort((a, c) => a.b - c.b)) {
        if (!mine(P.uid)) continue;
        // A page deleted here (its Undo still offered, or its records not cleared yet): nothing is stamped but the
        // windows deleted from it before it was, so that if it comes back (an edit made elsewhere), they don't.
        if (P.held || P.gone) {
          const M0 = L.mine[P.uid];
          if (M0 && !M0.gone && o.mode !== 'take' && Object.keys(M0.w).some(wid => !P.wins.has(wid))) winsGone(mineOf(P.uid, P.b), P);
          continue;
        }
        const uid = P.uid;
        // never synced; (take: the folder's board replaces this one; dropHere: this device's own pages a take still has to
        // remove here, once another page is shown)
        // (a take stamps the pins' page alone, o.only: every pin joins the new board)
        if ((!L.mine[uid] && P.placeholder) || (o.mode === 'take' && !(only && uid === only)) || (!L.mine[uid] && o.dropHere && o.dropHere.has(uid))) continue;
        if (L.mine[uid] && L.mine[uid].keep && L.mine[uid].keep === keepH(P)) continue;   // deleted elsewhere, still shown here, and not edited since
        seenPages.add(uid);
        const M = mineOf(uid, P.b);
        M.b = P.b;
        const back = M.gone;   // back here after a deletion (Undo, Bring back, re-created): built on the tombstone
        const pc = back ? M.gone.cover || {} : null;
        if (back) {
          note(now);
          items.push(n => { M.p = { exists: { h: '1', v: nv(back.exists[1], now)(n), rev: P.rev } }; M.gone = null; delete M.keep; delete M.keepW; touched.add(M); });
        } else if (!M.p.exists) { note(P.parts.name.at); items.push(n => { M.p.exists = { h: '1', v: nv({}, P.parts.name.at)(n), rev: P.rev }; touched.add(M); }); }
        else if (M.p.exists.rev !== P.rev) M.p.exists = Object.assign({}, M.p.exists, { rev: P.rev });
        for (const k of PAGE_PARTS) part(M, back ? null : M.p[k], P.parts[k], pc ? pc[k] : null, e => { M.p[k] = e; });
        for (const W of Array.from(P.wins.values())) {
          // (the page kept shown here although deleted elsewhere, and brought back by an edit made here: a window on it
          // that was deleted elsewhere too, and is as it was then, stays deleted)
          if (back && M.keepW && M.keepW[W.wid] === winH(W) && M.wgone[W.wid]) continue;
          const mw0 = back ? null : M.w[W.wid], tomb = !mw0 && M.wgone[W.wid];
          const mw = M.w[W.wid] = mw0 ? Object.assign({}, mw0, { ikey: W.ikey, p: Object.assign({}, mw0.p) }) : { ikey: W.ikey, p: {} };
          const cov = k => (back ? pc[`${W.wid}/${k}`] : tomb ? (tomb.cover || {})[k] : null);
          if (!mw0) {
            note(tomb ? now : W.parts.rect.at);
            items.push(n => { mw.p.exists = { h: '1', v: newV(W.parts.rect, tomb ? tomb.exists[1] : back ? pc[`${W.wid}/exists`] : null, tomb ? now : W.parts.rect.at)(n), rev: W.parts.rect.rev }; delete M.wgone[W.wid]; touched.add(M); });
          } else if (mw.p.exists && mw.p.exists.rev !== W.parts.rect.rev) mw.p.exists = Object.assign({}, mw.p.exists, { rev: W.parts.rect.rev });
          for (const k of WIN_PARTS) part(M, mw0 ? mw0.p[k] : null, W.parts[k], cov(k), e => { mw.p[k] = e; });
        }
        // windows in the ledger that aren't here now: deleted here
        if (!back) winsGone(M, P);
      }
      // pages in the ledger that aren't here now (deleted here, past their Undo)
      for (const uid of Object.keys(L.mine)) {
        if (seenPages.has(uid) || !mine(uid)) continue;
        const P = local.pages.get(uid), M0 = L.mine[uid];
        if (M0.gone || (P && P.held) || o.mode === 'take') continue;
        if (P && !P.gone) continue;   // (here, but not stamped: a placeholder the ledger has, say)
        if (first) {   // (a first round deletes nothing: the folder's version of the page is taken. A window deleted from it here
          // before, while linked, stays deleted: its tombstone is kept)
          delete L.mine[uid]; dropped1.add(uid);
          if (Object.keys(M0.wgone || {}).length) L.mine[uid] = Object.assign(newMine(uid, M0.b), { wgone: Object.assign({}, M0.wgone) });
          continue;
        }
        const M = mineOf(uid, M0.b);
        note(now);
        items.push(n => {
          const cover = {};
          for (const k of PAGE_PARTS) if (M.p[k] && M.p[k].v) cover[k] = vjoin(M.p[k].v[1], { [dev]: n });
          for (const [wid, mw] of Object.entries(M.w)) for (const k of WIN_PARTS.concat('exists')) if (mw.p[k] && mw.p[k].v) cover[`${wid}/${k}`] = vjoin(mw.p[k].v[1], Object.assign({ [dev]: n }, madeOf(wid)));
          for (const [wid, mw] of Object.entries(M.w)) for (const q of seenPend(mw)) {
            cover[`${wid}/data`] = vjoin(cover[`${wid}/data`] || {}, q.v[1]);
            const cw = copyWid(wid, ver(q.v));
            for (const k of WIN_PARTS.concat('exists')) cover[`${cw}/${k}`] = vjoin(cover[`${cw}/${k}`] || {}, madeOf(cw));
          }
          M.gone = { exists: nv(M.p.exists ? M.p.exists.v[1] : {}, now)(n), cover, seq: null, seen: now };
          M.p = {}; M.w = {}; touched.add(M);
        });
      }
      // 3. the theme, accent and text style. A change made here is a version whose counter is when it was made (themeAt,
      // accentAt, lettersAt), not the newest change stamped with it, so that two made apart (one while unlinked, say)
      // resolve to the later on every device. A value this device had before it synced with this folder (joining it or
      // switching to it) is no change: only its fingerprint is noted, and the folder's applies. Nor is one never chosen
      // here: a value from before 2026.11.16-4 (2026.11.17-2 for the text style), or one only received, which a ledger
      // rebuilt from an own file older than the last merge doesn't have. A ledger of this folder from before then has no
      // entry for it: one chosen here since (on this release, before its first round: Chrome asking to Reconnect the
      // folder after the update, say) is a change, as old as the choice. An empty folder (seed) gets this device's, as
      // old as the choice (the counters it brings from another folder say nothing about when that was; ctr is still
      // raised to it, so later stamps stay above it); one never chosen here (the default) as the oldest version there
      // can be, so that a choice made on another device that set up the same folder at once, before either had the
      // other's file, wins on both. (Neither chose one: the tie goes by device id, the same on every device.)
      const style = Object.assign({}, L.sync.style), fresh = o.mode === 'join' || o.mode === 'take';
      let sn = 0, styled = 0;
      for (const k of only ? [] : STYLE_PARTS) {
        const lp = local.style && local.style[k], E = style[k], quiet = QUIET_STYLE.includes(k);
        // (a quiet part chosen here that no file names: chosen before joining or switching to a folder that didn't name it,
        // say, whose value the merge then left as it was. It's a change, as old as the choice.)
        const unnamed = quiet && lp && lp.chosen && E && !E.v;
        if (!lp || (E && E.h === lp.h && !unnamed)) continue;
        // (a quiet part never chosen here gets no version, not even in an empty folder: no file names it until someone
        // chooses it, and that choice wins everywhere)
        if ((o.mode !== 'seed' || quiet) && (!lp.chosen || (!E && fresh))) { style[k] = { h: lp.h }; continue; }
        const low = !E && !lp.chosen, n = low ? 1 : !E || unnamed ? Math.max(1, fin(lp.at, now)) : Math.max(fin(lp.at, now), fin(o.ctr, 0) + 1, fin(o.maxSeen, 0) + 1);
        style[k] = { h: lp.h, v: arr({ by: dev, vv: vjoin(E && E.v ? E.v[1] : {}, { [dev]: n }), t: low ? 0 : fin(lp.at, now), u: false }) };
        sn = Math.max(sn, n); styled++;
      }
      if (!sameJSON(style, L.sync.style || {})) L.sync = Object.assign({}, L.sync, { style });
      let ctr = fin(o.ctr, 0);
      if (items.length) { ctr = Math.max(maxAt, ctr + 1, fin(o.maxSeen, 0) + 1); for (const f of items) f(ctr); }
      ctr = Math.max(ctr, sn);
      for (const M of touched) M.hist = Object.assign({}, M.hist, { local: true });
      for (const uid of cloned) if (L.mine[uid] && ledger0.mine[uid] && sameJSON(L.mine[uid], ledger0.mine[uid])) L.mine[uid] = ledger0.mine[uid];   // (unchanged: not written again)
      L.sync.ctr = ctr;
      const fixes = [];
      for (const [key, value] of fix) {
        const type = key.split(':')[0];
        fixes.push(value === null ? { key, del: true } : { key, type, value, rev: fixRev(key) });
      }
      local.fixes = fixes;
      for (const f of fixes) { const r = local.recs.get(f.key); if (r && !f.del) local.recs.set(f.key, Object.assign({}, r, { value: f.value, rev: f.rev })); }
      const rr = records(L);
      if (dropped1.size) L.dropped1 = dropped1;
      return { ledger: L, ctr, fixes, settings: sp, stamped: items.length + styled, partsChanged: items.length > 0 || fixes.length > 0 || styled > 0, put: rr.put, del: rr.del };
    }

    // ---- join: the ledger and the peers' files → for each part, the versions no other includes (the later main, and
    // for content the concurrent ones pending), and where each value is.
    function viewsOf(ledger, peers, dev, local) {
      const pages = new Map(), dropped = (ledger.sync && ledger.sync.dropped) || {};
      // (a deletion this device has collected (gc): the other devices' files may still hold it for a while, and it isn't
      // taken back from them)
      const collected = (k, T) => !!dropped[k] && leq(T.vv, dropped[k].vv);
      const pv = uid => { if (!pages.has(uid)) pages.set(uid, { exists: [], parts: {}, wins: new Map(), inPeers: false, ident: null }); return pages.get(uid); };
      const wv = (p, wid) => { if (!p.wins.has(wid)) p.wins.set(wid, { exists: [], parts: {}, ident: null }); return p.wins.get(wid); };
      const add = (o, k, v) => { (o[k] || (o[k] = [])).push(v); };
      // (local: this device's board, for its contents without their images, see bareOf)
      const without = (uid, wid, k, h) => { const W = (k === 'data' || k === 'conf') && local && local.pages.get(uid) && local.pages.get(uid).wins.get(wid); return W && W.parts[k].h === h ? bareOf(W.parts[k].val, h, local.H) : {}; };
      for (const [uid, M] of Object.entries(ledger.mine)) {
        const p = pv(uid);
        if (M.gone) p.exists.push(ver(M.gone.exists, { h: '0', val: false, has: true, src: 'local', cover: M.gone.cover || {} }));
        else if (M.p && M.p.exists && M.p.exists.v) p.exists.push(ver(M.p.exists.v, { h: '1', val: true, has: true, src: 'local' }));
        for (const k of PAGE_PARTS) {
          const E = M.p && M.p[k];
          if (!E || !E.v) continue;
          add(p.parts, k, ver(E.v, { h: E.h, src: 'local', ref: E.ref }));
          for (const q of E.pending || []) add(p.parts, k, ver(q.v, { h: q.h, val: q.val, has: true, src: 'pending' }));
        }
        for (const [wid, mw] of Object.entries(M.w || {})) {
          const w = wv(p, wid), [widgetId, nStr] = String(mw.ikey || '').split(':');
          w.ident = w.ident || { widgetId, n: +nStr || 1 };
          if (mw.p.exists && mw.p.exists.v) w.exists.push(ver(mw.p.exists.v, { h: '1', val: true, has: true, src: 'local' }));
          for (const k of WIN_PARTS) {
            const E = mw.p[k];
            if (!E || !E.v) continue;
            add(w.parts, k, ver(E.v, Object.assign({ h: E.h, src: 'local' }, without(uid, wid, k, E.h))));
            for (const q of E.pending || []) add(w.parts, k, ver(q.v, Object.assign({ h: q.h, val: q.val, has: true, src: 'pending' }, local ? bareOf(q.val, q.h, local.H) : {}, q.here ? { here: true } : {})));
          }
        }
        for (const [wid, T] of Object.entries(M.wgone || {})) wv(p, wid).exists.push(ver(T.exists, { h: '0', val: false, has: true, src: 'local', cover: T.cover || {} }));
      }
      const drop1 = ledger.dropped1 || new Set();
      for (const peer of peers) {
        for (const [uid, pp] of peer.pages) {
          if (peer.dev === dev && drop1.has(uid)) continue;
          const p = pv(uid);
          if (peer.dev !== dev) { p.inPeers = true; (p.zs || (p.zs = new Map())).set(peer.dev, new Map(Array.from(pp.wins, ([wid, pw]) => [wid, pw.ident.z]))); }
          p.exists.push(pp.exists);
          for (const k of PAGE_PARTS) if (pp.parts[k]) add(p.parts, k, pp.parts[k]);
          for (const [wid, pw] of pp.wins) {
            if (peer.dev === dev && drop1.has(`${uid} ${wid}`)) continue;
            const w = wv(p, wid);
            w.ident = w.ident || pw.ident;
            w.exists.push(pw.exists);
            for (const k of WIN_PARTS) if (pw.parts[k]) add(w.parts, k, pw.parts[k]);
            for (const q of pw.pending) add(w.parts, 'data', q);
          }
        }
        for (const [uid, T] of peer.gone.pages) { if (collected(uid, T)) continue; const p = pv(uid); if (peer.dev !== dev) p.inPeers = true; p.exists.push(T); }
        for (const T of peer.gone.wins.values()) if (!collected(`${T.page} ${T.wid}`, T.exists)) wv(pv(T.page), T.wid).exists.push(T.exists);
      }
      return pages;
    }
    // One part's versions → { main, pending }: dominated versions go, equal values become one (vectors joined), the later
    // is main. kind 'data': the others stay pending (both kept), and an emptied (null) one gives way to content;
    // 'lww': the later wins and its vector joins the others'; 'join': the same, after any emptied one, and also: the others
    // with content, whose bookmarks plan joins in (joinMarks).
    function joinVers(list, kind, dev, rank) {
      let vs = list.filter(Boolean);
      if (!vs.length) return null;
      const covers = vs.filter(v => v.cover);
      const equal = (a, b) => a.h === b.h || (!!a.bh && a.bh === b.bh);
      const merge = (g, v) => {
        // (one content, with more of its images on one side: that one, whoever has it, at both vectors. See bareOf)
        if (g.h !== v.h) {
          const top = (v.pics - g.pics || later(v, g, rank)) > 0 ? v : g;
          return Object.assign({}, top, { vv: vjoin(g.vv, v.vv) }, g.here || v.here ? { here: true } : {});
        }
        const top = later(v, g, rank) > 0 ? v : g, other = top === v ? g : v;
        const out = Object.assign({}, top, { vv: vjoin(g.vv, v.vv) });
        if (other.src === 'local' && top.src !== 'local') { out.src = 'local'; out.has = other.has; out.val = other.val; out.scale = other.scale; out.ref = other.ref || top.ref; }
        else if (!top.has && other.has && top.src !== 'local') { out.has = true; out.val = other.val; out.src = other.src; out.scale = other.scale; }
        if (g.cover || v.cover) out.cover = vjoin(g.cover || {}, v.cover || {});
        if (g.here || v.here) out.here = true;
        if (!out.ref) out.ref = other.ref;
        return out;
      };
      let loop = false;
      for (let guard = 0; guard < 50; guard++) {
        const keep = [];
        // (versions that each include a later change by another's device, such as a cleared note's older text from another
        // device beside a text whose device kept its newer one as a copy: none would be left. Then only a version another
        // includes goes, and see loop below)
        const all = vs.length > 1 && vs.every(v => vs.some(w => w !== v && superseded(v, w)));
        if (all) loop = true;
        const over = all ? (v, w) => leqMove(v.vv, w.vv) && !leq(w.vv, v.vv) : superseded;
        for (const v0 of vs) {
          if (vs.some(w => w !== v0 && over(v0, w))) continue;
          // (what a version it replaces only by its device's later change had settled stays settled: its vector joins in)
          let v = v0;
          // (but never a move: this content isn't the one it moved)
          for (const u of vs) if (u !== v0 && !leqMove(u.vv, v.vv) && over(u, v0)) v = Object.assign({}, v, { vv: vjoin(v.vv, unmoved(u.vv)) });
          const i = keep.findIndex(w => equal(w, v));
          if (i >= 0) keep[i] = merge(keep[i], v); else keep.push(v);
        }
        const same = keep.length === vs.length;
        vs = keep;
        if (same) break;
      }
      vs.sort((a, b) => later(b, a, rank));
      const J = { main: null, pending: [], clash: vs.length > 1, mine: vs.some(v => v.by === dev), devs: vs.map(v => v.by) };
      if (kind === 'data') {
        const content = vs.filter(v => v.h !== NULL_H), empty = vs.filter(v => v.h === NULL_H);
        if (loop) {
          // (each was replaced on its own device by a change that isn't here: a text kept as a copy, or a cleared note.
          // The window is cleared, at the vector they all hold, named for the device that changed it last)
          const vv = vs.reduce((a, v) => vjoin(a, v.vv), {}), by = Object.keys(vv).sort((a, b) => vv[b] - vv[a] || (a < b ? 1 : -1))[0];
          J.main = { by, vv, t: Math.max(...vs.map(v => v.t)), u: false, h: NULL_H, val: null, has: true, src: 'loop' };
          J.clash = false;
        } else if (content.length && empty.length) {
          J.main = Object.assign({}, content[0], { vv: empty.reduce((a, v) => vjoin(a, v.vv), content[0].vv) });
          J.pending = content.slice(1);
        } else { J.main = vs[0]; J.pending = vs.slice(1); }
      } else {
        const content = kind === 'join' ? vs.filter(v => v.h !== NULL_H) : [], top = content[0] || vs[0];
        J.main = Object.assign({}, top, { vv: vs.reduce((a, v) => vjoin(a, v.vv), {}) });
        if (content.length > 1) J.also = content.slice(1);
      }
      const unite = list => list.reduce((a, v) => { for (const k in v.cover) a[k] = vjoin(a[k] || {}, v.cover[k]); return a; }, {});
      if (covers.length) J.cover = unite(covers);
      // (a shown version beside deletions it hadn't seen: what they had seen, see shown. One shown at a deletion's own
      // vector, see plan, had seen that one)
      const rival = covers.filter(v => !covered(v, vs[0].vv));
      if (!vs[0].cover && rival.length) J.rival = unite(rival);
      return J;
    }
    function join(ledger0, peers, o = {}) {
      const dev = o.dev, now = fin(o.now, 0), mode = o.mode || null, isLater = o.isLater || (() => false);
      const views = viewsOf(ledger0, peers || [], dev, o.local);
      // (o.photos false, in Chrome: a page's background photo is each device's own. Its entry in the ledger stays as it is.)
      if (o.photos === false) for (const p of views.values()) { delete p.parts.photo; delete p.parts.photoLook; }
      const state = { pages: new Map(), dev, mode, maxSeen: fin(ledger0.sync && ledger0.sync.maxSeen, 0), peers: [] };
      for (const peer of peers || []) {
        if (peer.dev === dev) continue;
        state.peers.push({ dev: peer.dev, seq: peer.seq, name: peer.name, at: peer.at, left: peer.left, folder: peer.folder });
        let m = 0;
        const see = v => { if (v && v.by !== dev) { const n = nOf(v); if (n > m) m = n; } };
        for (const pp of peer.pages.values()) { see(pp.exists); for (const k in pp.parts) see(pp.parts[k]); for (const pw of pp.wins.values()) { see(pw.exists); for (const k in pw.parts) see(pw.parts[k]); pw.pending.forEach(see); } }
        for (const T of peer.gone.pages.values()) see(T);
        for (const k in peer.style || {}) see(peer.style[k]);
        state.maxSeen = Math.max(state.maxSeen, Math.min(m, now + fin(o.aheadMax, DEF.aheadMs)));
      }
      for (const [uid, p] of views) {
        // 'join' (a device that never synced, joining a folder with a board): for pages both have, the folder's values stay
        const rank = mode === 'join' && p.inPeers ? v => (v.by === dev && (v.src === 'local' || v.src === 'pending') ? 0 : 1) : null;
        const S = { uid, pins: uid === PIN_UID, exists: joinVers(p.exists, 'lww', dev, rank), parts: {}, wins: new Map(), inPeers: p.inPeers, zs: p.zs };
        if (!S.exists) continue;
        S.cover = S.exists.cover || null;
        // (and where the folder deleted the page or a window on it, this device's versions of it are its old copy, not
        // edits made since: the deletion covers them, and the Board history version saved before joining keeps them)
        const mineOf = list => (list || []).filter(v => v.by === dev && (v.src === 'local' || v.src === 'pending'));
        const coverMine = (C, key, list) => { for (const v of mineOf(list)) C[key] = vjoin(C[key] || {}, v.vv); };
        if (rank && S.exists.main.h === '0' && S.cover) {
          S.cover = Object.assign({}, S.cover);
          for (const k of PAGE_PARTS) coverMine(S.cover, k, p.parts[k]);
          for (const [wid, w] of p.wins) { coverMine(S.cover, `${wid}/exists`, w.exists); for (const k of WIN_PARTS) coverMine(S.cover, `${wid}/${k}`, w.parts[k]); }
        }
        for (const k of PAGE_PARTS) if (p.parts[k]) S.parts[k] = joinVers(p.parts[k], 'lww', dev, rank);
        for (const [wid, w] of p.wins) {
          const ex = joinVers(w.exists, 'lww', dev, rank);
          if (!ex) continue;
          const SW = { wid, ident: w.ident || { widgetId: wid.split('@')[0], n: 1 }, exists: ex, cover: ex.cover || null, parts: {} };
          if (rank && ex.main.h === '0' && SW.cover) { SW.cover = Object.assign({}, SW.cover); for (const k of WIN_PARTS) coverMine(SW.cover, k, w.parts[k]); }
          for (const k of WIN_PARTS) if (w.parts[k]) SW.parts[k] = joinVers(w.parts[k], k !== 'data' ? 'lww' : joins(SW.ident.widgetId) ? 'join' : isLater(SW.ident.widgetId) ? 'lww' : 'data', dev, rank);
          // (content a deletion of the window or its page had seen, still pending: it was deleted on purpose, and isn't
          // kept as a copy if an edit the deletion hadn't seen brings the window back. It joins the window's own version,
          // so that it stays settled once the deletion is no longer in any file.)
          const dc = [SW.cover && SW.cover.data, S.cover && S.cover[`${wid}/data`]].filter(Boolean), J = SW.parts.data;
          const gone = J && dc.length ? J.pending.filter(v => dc.some(C => covered(v, C))) : [];
          if (gone.length) SW.parts.data = Object.assign({}, J, { main: Object.assign({}, J.main, { vv: gone.reduce((a, v) => vjoin(a, v.vv), J.main.vv) }), pending: J.pending.filter(v => !gone.includes(v)) });
          const d = SW.parts.data;
          // the copy of a losing version is made by its author, or by anyone once the author is idle or gone (§4.2)
          if (d && d.pending.length) d.copy = d.pending.filter(v => v.by === dev || (o.idle && o.idle(v.by)) || (o.left && o.left(v.by)));
          S.wins.set(wid, SW);
        }
        state.pages.set(uid, S);
      }
      // the theme, accent and text style: the later change ('join': the folder's before this device's)
      state.style = {};
      for (const k of STYLE_PARTS) {
        const E = ((ledger0.sync || {}).style || {})[k], list = (peers || []).map(p => p.style && p.style[k]).filter(Boolean);
        if (E && E.v) list.push(ver(E.v, { h: E.h, src: 'local' }));
        const J = joinVers(list, 'lww', dev, mode === 'join' ? v => (v.by === dev && v.src === 'local' ? 0 : 1) : null);
        if (J) state.style[k] = J;
      }
      return state;
    }
    // Which pages and windows show, from the joined state alone (every device agrees): a deleted one shows again
    // if some version of a part that brings it back isn't covered by what its deleter had seen. (A window's language
    // never does: Rule 2. A tombstone from 2026.11.27-1 has no language in its cover.)
    function shown(state) {
      const pages = new Set(), wins = new Map();
      const out = (J, cover, open) => !!J && [J.main].concat(J.pending).some(v => (!open || v.h === TRUE_H) && !covered(v, cover));
      // (a window that shows a pin: only content of its own brings it back, an older release's typing. Pin… taking its
      // content away doesn't, as its pin part doesn't: Rule 2)
      const backs = (S, W, C, pre = '') => backOf(S, W).some(k => (W.pinSet ? !!W.parts[k] && [W.parts[k].main].concat(W.parts[k].pending).some(v => v.h !== NULL_H && !covered(v, C[pre + k])) : out(W.parts[k], C[pre + k], k === 'open')));
      for (const [uid, S] of state.pages) {
        const alive = new Set();
        // (a window shown beside a deletion its version hadn't seen, brought back on a device whose own deletion hadn't
        // seen an edit, say: still deleted if such deletions had seen every edit that would bring it back, whichever
        // counter is the larger. A page the same way.)
        for (const [wid, W] of S.wins) {
          W.pinSet = !!W.parts.pin && W.parts.pin.main.h !== NULL_H;   // (a window that shows a pin: see backOf)
          const C = W.exists.main.h === '1' ? W.exists.rival : W.cover;
          if ((W.exists.main.h === '1' && !C) || (C && backs(S, W, C))) alive.add(wid);
        }
        const PC = S.exists.main.h === '1' ? S.exists.rival : S.cover;
        let on = S.exists.main.h === '1' && !PC;
        if (!on && PC) {
          on = PAGE_BACK.some(k => out(S.parts[k], PC[k])) ||
            Array.from(alive).some(wid => { const W = S.wins.get(wid); return !covered(W.exists.main, PC[`${wid}/exists`]) || backs(S, W, PC, `${wid}/`); });
        }
        if (on || S.pins) { pages.add(uid); wins.set(uid, alive); }   // (the pins' page is never deleted)
      }
      return { pages, wins };
    }
    // The pages whose winning photo is another device's: their pictures, read from Photos, go to plan as opts.photos.
    function photosWanted(state, local) {
      const out = [], sh = shown(state);
      for (const [uid, S] of state.pages) {
        const J = S.parts.photo, P = local.pages.get(uid);
        if (!sh.pages.has(uid) || !J || J.main.src === 'local' || J.main.h === '-' || (P && P.parts.photo.h === J.main.h)) continue;
        out.push({ uid, key: J.main.val, ref: J.main.ref || null });
      }
      return out;
    }
    // The pictures in Photos plan needs (Link reads them, see picsFor): those another device's winning content names
    // where this device's differs, and those of the copies plan would make and of the bookmarks it joins. [{uid, wid, file, name: the page's}]
    function picsWanted(state, local) {
      const out = [], sh = shown(state);
      for (const [uid, S] of state.pages) {
        if (!sh.pages.has(uid)) continue;
        const LP = local.pages.get(uid), on = sh.wins.get(uid) || new Set(), N = S.parts.name;
        const name = N && N.main.src !== 'local' && typeof N.main.val === 'string' ? N.main.val : LP ? LP.parts.name.val : '';
        for (const [wid, SW] of S.wins) {
          const J = SW.parts.data, LW = LP && LP.wins.get(wid);
          if (!J || !on.has(wid)) continue;
          for (const v of (LW && LW.parts.data.h === J.main.h ? [] : [J.main]).concat(J.copy || [], J.also || [])) {
            if (v.src !== 'local') for (const file of refsIn(v.val) || []) out.push({ uid, wid, file, name });
          }
        }
      }
      return out;
    }

    // The images plan would put back (mend) that no window, pin, or image in Mine here has, by their ids: one the teacher
    // deleted from Mine, say, in a window deleted on another device, then put back there. The caller may have them still, in
    // Board history: they go to plan as opts.images.
    function imagesWanted(state, local, ledger0) {
      const out = new Set(), sh = shown(state), pool = poolOf(local, ledger0);
      for (const [uid, S] of state.pages) {
        const LP = local.pages.get(uid), on = sh.wins.get(uid) || new Set();
        for (const [wid, SW] of S.wins) for (const k of ['data', 'conf']) {
          const J = SW.parts[k], LW = LP && LP.wins.get(wid);
          if (!J || !on.has(wid)) continue;
          for (const v of (LW && LW.parts[k].h === J.main.h ? [] : [J.main]).concat(J.pending, J.also || [])) {
            if (v.src === 'local' || !lacks(v.val).length) continue;
            const here = pool.find(v.val);
            for (const id of lacks(v.val)) if (!(id in here)) out.add(id);
          }
        }
      }
      return Array.from(out);
    }

    // The images this device's own windows and pins name, and that it has nowhere, by their ids. A live peer's file may carry
    // them: they go to plan as opts.brought (in Chrome, where such a content is the same version with them or without).
    function imagesLacked(local, ledger0) {
      const out = new Set(), pool = poolOf(local, ledger0);
      for (const P of local.pages.values()) if (!P.gone && !P.held) for (const W of P.wins.values()) for (const k of ['data', 'conf']) {
        const here = pool.find(W.parts[k].val);
        for (const id of lacks(W.parts[k].val)) if (!(id in here)) out.add(id);
      }
      return Array.from(out);
    }

    // ---- plan: the writes, ledger and settings that make this device show the joined state, honoring holds; copies
    // made here; the summary for messages and Board history. Pass the same now as to stamp.
    function plan(state, local, ledger0, o = {}) {
      const H = local.H, dev = o.dev, now = fin(o.now, 0), mode = o.mode || state.mode || null;
      const L = own(ledger0), sh = shown(state);
      // (a counter for the versions the plan makes: o.n only if it hasn't been given out yet, never the stamp's, which a
      // version already published may have)
      let n = fin(o.n, 0) > fin(L.sync.ctr, 0) ? fin(o.n, 0) : 0;
      const N = () => n || (n = Math.max(fin(L.sync.ctr, 0) + 1, fin(state.maxSeen, 0) + 1, now));
      const nv = (base, t) => ({ by: dev, vv: vjoin(base || {}, { [dev]: N() }), t: fin(t, now), u: false });
      const W = new Map(), ifRev = {};
      const revOf = key => local.revs.get(key) || 0;
      let curW = null;   // (the keys written for the page being planned: see onlyPinsClosed)
      const put = (key, type, value) => { ifRev[key] = revOf(key); const rev = Math.max(revOf(key) + 1, now); W.set(key, { key, type, value, rev }); if (curW) curW.add(key); return rev; };
      const del = key => { if (local.revs.has(key) || W.has(key)) { ifRev[key] = revOf(key); W.set(key, { key, del: true }); if (curW) curW.add(key); } return -1; };   // (-1: written, as no record)
      for (const f of local.fixes || []) { ifRev[f.key] = revOf(f.key); W.set(f.key, f.del ? { key: f.key, del: true } : Object.assign({}, f, { rev: Math.max(revOf(f.key) + 1, now) })); }
      // (switching to another folder's board isn't held back by a busy window: what it showed is in the Board history
      // version saved before switching, §3.5)
      const restful = o.holds && o.holds.restful || new Set(), holdP = new Set(o.holds && o.holds.pages || []), holdW = new Set(mode === 'take' ? [] : o.holds && o.holds.wins || []), histFailed = new Set(o.histFailed || []);
      const dropHere = new Set(o.dropHere || []);   // (this device's own pages that an earlier take still has to remove here)
      const photos = o.photos || {}, isLater = o.isLater || (() => false), isSingle = o.isSingle || (() => false);
      // (a content's pictures from Photos, o.pics, checked against its version's fingerprint: the content, or undefined
      // while one isn't here, or isn't the one named)
      const full = (val, h) => { const f = fill(val, o.pics); return f === undefined || (f !== val && partH('data', f, 1, H) !== h) ? undefined : f; };
      // The images a content names and doesn't carry, put back from this device, while its old content is still here. (Taken
      // from Chrome, it carries none. In a folder, it may come from a device that never had them.)
      const pool = poolOf(local, ledger0, Object.assign({}, o.images, o.brought)), mend = val => (isObj(val) ? withPics(val, pool.find(val)) : val);
      // (In Chrome, with a live peer, opts.brought has the images its file brings, if any. Then a content here that lacks one
      // gets it, from there or from another window here, though its fingerprint is the same. Written once, as the same
      // version: it's no change of anyone's.)
      const bring = val => (H.bare && o.brought ? mend(val) : val);
      const nameOf = d => (typeof o.names === 'function' ? o.names(d) : o.names && o.names[d]) || '';
      // (new page ids: o.freeIds.board() from the board, which also knows the ids Board history still uses; or a list, or the first free id)
      const free = Array.isArray(o.freeIds) ? o.freeIds.slice() : [];
      let nextB = typeof o.freeIds === 'number' ? o.freeIds : Math.max(0, fin(+local.settings.lastBoard, 0), ...Array.from(local.byB.keys())) + 1;
      const newB = () => (o.freeIds && typeof o.freeIds.board === 'function' ? o.freeIds.board() : free.length ? free.shift() : nextB++);
      const sum = { from: [], pages: {}, leave: null, placeholder: false, dropHere: [], held: 0, pics: 0, style: [] }, from = new Set();   // (pics: how many of those held only wait for a picture)
      const undo = { swaps: [], skip: [] };
      const sp = { gone: [], order: {}, lastBoard: 0 };
      const ps = (uid, b) => sum.pages[uid] || (sum.pages[uid] = { b, name: '', changed: false, added: false, deleted: false, back: false, here: false, placeholder: false,
        renamed: null, risky: false, undone: null, mineUndone: null, clashes: [], quiet: false, from: [] });
      const valOf = (V, lp) => (V.src === 'local' ? (lp ? lp.val : null) : V.val);
      const anyShown = Array.from(sh.pages).some(u => u !== PIN_UID);   // (pins alone are no board: a placeholder stays for them)
      // The pins held back this round, new here and waiting for a picture: a window that shows one keeps what it has.
      const pinWait = new Set();
      const posOf = S2 => { const J = S2.parts.pos; if (!J) return 0; return fin(J.main.src === 'local' ? (local.pages.get(S2.uid) || { parts: { pos: {} } }).parts.pos.val : J.main.val, 0); };
      let joinTop = null;
      const joinOrder = [];
      if (mode === 'join') {
        for (const S2 of state.pages.values()) if (sh.pages.has(S2.uid)) { if (S2.inPeers) joinTop = Math.max(joinTop === null ? -Infinity : joinTop, posOf(S2)); else joinOrder.push(S2); }
        joinOrder.sort((a, c) => posOf(a) - posOf(c) || (a.uid < c.uid ? -1 : 1));
        joinOrder.splice(0, joinOrder.length, ...joinOrder.map(S2 => S2.uid));
      }
      const setMine = (uid, m) => { if (!L.mine[uid] || !sameJSON(L.mine[uid], m)) L.mine[uid] = m; };
      const tomb = (J, cover, T0) => ({ exists: arr(J.main), cover: cover || {}, seq: T0 ? T0.seq : null, seen: T0 ? T0.seen : now });
      // The value a part's entry carries in the ledger, and the entry itself.
      // (pics: the images it lacks that this device has, kept beside it. Its copy may be made much later, and elsewhere, once
      // no window here has them)
      const pendOf = (J, lp) => J.pending.map(p => {
        const val = p.src === 'local' ? (lp ? lp.val : null) : p.val, pics = pool.find(val);
        return Object.assign({ v: arr(p), val, h: p.h }, p.here || (lp && !lp.skipped && lp.h === p.h) ? { here: 1 } : {}, Object.keys(pics).length ? { pics } : {});
      });
      const entry = (J, lp, oldE, wrote, val, extra) => {
        const e = { h: J.main.h, v: arr(J.main), rev: wrote === -1 ? 0 : wrote || (lp ? lp.rev : 0) };
        if (J.pending.length) e.pending = pendOf(J, lp);
        if (wrote && (!oldE || oldE.h !== J.main.h)) {
          e.applied = wrote === -1 ? now : wrote;
          // (an earlier merge of this part that no write here has been based on yet: what was before it, and what it
          // wrote, count as old values too, see stamp; a change made without seeing either is concurrent with both)
          if (oldE && oldE.applied && (oldE.prevV || oldE.prevH)) Object.assign(e, { prevH: oldE.prevH, prevHs: Array.from(new Set((oldE.prevHs || []).concat(oldE.h))).slice(-8) }, oldE.prevV ? { prevV: oldE.prevV } : {});
          else if (oldE && oldE.v) { e.prevH = oldE.h; e.prevV = oldE.v; }
          // (no entry yet: a take, or a page shown here that the ledger had no part of. What this record held is still
          // the old value a tab that hadn't seen this write may save)
          else if (!oldE && lp && !lp.skipped) e.prevH = lp.h;
          // (a content or settings with images: its fingerprint of each kind. Only its value gives the other one, and rekey no
          // longer has it once this device has moved between Chrome and a folder)
          const both = lp && !lp.skipped && (lp.part === 'data' || lp.part === 'conf') ? prints(lp.val) : '';
          if (Array.isArray(both)) e.prevHs = Array.from(new Set((e.prevHs || []).concat(both))).slice(-16);
          if (val !== undefined) e.val = clone(val === undefined ? null : val);
        } else if (!wrote && oldE && oldE.applied && oldE.h === J.main.h) for (const k of ['applied', 'prevH', 'prevHs', 'prevV', 'prevSc', 'val']) if (k in oldE) e[k] = oldE[k];   // (kept until a write based on it: see stamp)
        return Object.assign(e, extra);
      };
      const pinVals = new Map();   // (each pin's content, by its wid)
      // (the pins' page first: a page window then knows which pins wait this round, and what they hold)
      const uids = sortBy(Array.from(new Set(Array.from(state.pages.keys()).concat(Array.from(local.pages.keys())))), x => (x === PIN_UID ? '' : x));
      for (const uid of uids) {
        const S0 = state.pages.get(uid), LP = local.pages.get(uid), M = L.mine[uid], pins = uid === PIN_UID;
        const S = S0 && Object.assign({}, S0, { parts: Object.assign({}, S0.parts) });
        if ((LP && LP.held) || holdP.has(uid)) { if (LP && !LP.gone) sp.order[LP.b] = [LP.parts.pos.val, uid]; continue; }
        // (the pins' page with no version anywhere: kept as it is, in every mode)
        if (!S && pins) continue;
        if (!S) {
          // not in the ledger or the folder: an untouched placeholder (it goes once the folder has a board), or, when
          // switching to another folder's board, this device's own pages (deleted here only, and kept in Board history)
          if (!LP || LP.gone) continue;
          if ((LP.placeholder && anyShown) || mode === 'take' || dropHere.has(uid)) {
            if (uid === o.pageShown) { sum.leave = uid; sum.placeholder = !!LP.placeholder; sp.order[LP.b] = [LP.parts.pos.val, uid]; if (!LP.placeholder) sum.dropHere.push(uid); continue; }
            sp.gone.push(['add', LP.b, now]);
            Object.assign(ps(uid, LP.b), { deleted: true, here: true, placeholder: LP.placeholder, risky: !LP.placeholder, name: LP.parts.name.val });
          } else sp.order[LP.b] = [LP.parts.pos.val, uid];
          continue;
        }
        const show = pins || sh.pages.has(uid);   // (the pins' page is never deleted)
        if (!show) {
          const wgone = {};
          for (const [wid, SW] of S.wins) if (SW.exists.main.h === '0') wgone[wid] = tomb(SW.exists, SW.cover, M && M.wgone && M.wgone[wid]);
          if (LP && !LP.gone) {
            if (histFailed.has(uid) || uid === o.pageShown) {
              if (uid === o.pageShown && !histFailed.has(uid)) sum.leave = uid; else sum.held++;
              sp.order[LP.b] = [LP.parts.pos.val, uid];
              // (no entry of its own, as in a new ledger, or joining, where this device's versions of it count as covered
              // by the deletion only in this round: the deletion, with what the page holds now, so that only an edit made
              // here brings it back)
              // (and of each window on it that was deleted elsewhere too, as it is here now: see stamp)
              const keepW = {};
              for (const wid of Object.keys(wgone)) if (LP.wins.has(wid)) keepW[wid] = winH(LP.wins.get(wid));
              if (!M || (!M.gone && (mode === 'join' || !M.p || !M.p.exists))) setMine(uid, Object.assign(newMine(uid, LP.b), { hist: (M && M.hist) || { at: 0, local: false }, gone: tomb(S.exists, S.cover, null), wgone, keep: keepH(LP) }, Object.keys(keepW).length ? { keepW } : {}));
              continue;
            }
            sp.gone.push(['add', LP.b, now]);
            Object.assign(ps(uid, LP.b), { deleted: true, changed: true, risky: true, name: LP.parts.name.val, from: [S.exists.main.by], at: fin(S.exists.main.t, now) });
            from.add(S.exists.main.by);
          }
          // (deleted here now: each window on it that was deleted elsewhere too, as it is here, so that the page's Undo
          // or Bring back doesn't bring that window back, see stamp. Kept while the page stays deleted)
          const kw = {};
          if (LP && !LP.gone) for (const wid of Object.keys(wgone)) if (LP.wins.has(wid)) kw[wid] = winH(LP.wins.get(wid));
          const keepW = Object.keys(kw).length ? kw : M && M.gone && M.keepW;
          setMine(uid, Object.assign({ uid, b: LP ? LP.b : M ? M.b : 0, p: {}, w: {}, hist: (M && M.hist) || { at: 0, local: false }, quiet: null,
            gone: tomb(S.exists, S.cover, M && M.gone), wgone }, keepW ? { keepW } : {}));
          continue;
        }
        // ---- a page that shows
        let b = LP ? LP.b : 0;
        const acc = { applied: [], replaced: [] };   // versions taken from other devices, and the entries they replaced
        const sumP = ps(uid, b);
        // back: 'returned' (brought back on another device: its Undo, Bring back, made again) or 'edit' (below)
        if (!LP) { b = newB(); sumP.b = b; if (M && M.gone) sumP.back = 'returned'; else sumP.added = true; sp.lastBoard = Math.max(sp.lastBoard, b); }
        else if (LP.gone) { sp.gone.push(['remove', b]); sumP.back = 'returned'; }
        const nm = { uid, b, p: {}, w: {}, hist: (M && M.hist) || { at: 0, local: false }, quiet: (M && M.quiet) || null, gone: null, wgone: {} };
        let pageChanged = !LP || LP.gone;
        curW = new Set();
        const pinClosed = new Set(), wids = new Set();   // (pinned windows closed elsewhere, quietly; the pins this round changed here)
        // shown although deleted (an edit its deleter hadn't seen): the deletion's own version, as shown. Every device
        // does the same, and in a file a shown version beats the deletion with the same vector (§4.1: the larger h).
        const ex = S.exists.main;
        if (S.exists.main.h !== '1' && !pins) sumP.back = 'edit';
        const tv = {}, held = {};
        // (a new size rescales every window on the page: it waits while one of them is busy)
        const busyHere = !!LP && !LP.gone && !(M && M.gone) && Array.from(LP.wins.values()).some(W2 => holdW.has(`${b}:${W2.ikey}`));
        for (const k of PAGE_PARTS) {
          const J = S.parts[k], lp = LP && LP.parts[k];
          if (!J) { tv[k] = lp ? lp.val : undefined; continue; }
          if (histFailed.has(uid) && J.clash && J.main.src !== 'local') held[k] = true;
          if (k === 'size' && busyHere && lp && lp.h !== J.main.h) held[k] = true;
          if (k === 'photo' && J.main.src !== 'local' && J.main.h !== '-' && (!lp || lp.h !== J.main.h) && !photos[uid]) held[k] = true;
          if (held[k]) sum.held++;
          tv[k] = held[k] ? (lp ? lp.val : k === 'photo' ? null : undefined) : valOf(J.main, lp);
          if (!held[k] && (!lp || lp.h !== J.main.h)) { if (J.main.src !== 'local') { acc.applied.push(J.main); if (M && M.p[k] && M.p[k].v) acc.replaced.push(M.p[k].v); } pageChanged = true; }   // (a hold has no version)
        }
        // join mode: this device's own pages go after the folder's
        if (mode === 'join' && !S.inPeers && S.parts.pos) {
          const at = joinOrder.indexOf(uid);
          if (at >= 0 && joinTop !== null) {
            tv.pos = joinTop + 1 + at;
            S.parts.pos = { main: Object.assign(nv(S.parts.pos.main.vv, now), { h: hj(tv.pos), src: 'plan' }), pending: [], clash: false };
            pageChanged = true;
          }
        }
        const size = tv.size || { scale: H.scale, shape: '16:9' };
        // the board record
        let boardRev = 0;
        const oldName = LP ? LP.parts.name.val : null;
        if (!pins && (!LP || LP.gone || ['name', 'look', 'size', 'pos'].some(k => S.parts[k] && !held[k] && (!LP.parts[k] || LP.parts[k].h !== S.parts[k].main.h)))) {
          const base = LP ? clone(LP.value) || {} : {};
          boardRev = put(`board:${b}`, 'board', Object.assign(base, { id: b, uid, name: typeof tv.name === 'string' ? tv.name : MERGE_NAMES.page1, background: clone(tv.look) || { color: null, pattern: 'none' },
            scale: size.scale, shape: size.shape, layout: H.canvasFor(size.scale), pos: fin(tv.pos, 0) }));
        }
        nm.p.exists = { h: '1', v: arr(ex), rev: boardRev || (LP ? LP.rec.rev || 0 : 0) };
        for (const k of ['name', 'look', 'size', 'pos']) {
          const J = S.parts[k], lp = LP && LP.parts[k];
          if (!J) { if (M && M.p[k]) nm.p[k] = M.p[k]; continue; }
          if (held[k]) { if (M && M.p[k]) nm.p[k] = M.p[k]; continue; }
          // (only the parts this write changed are noted as written by it: another part of the record keeps what an earlier
          // merge noted, see stamp)
          const chg = !!boardRev && (!lp || lp.h !== J.main.h);
          nm.p[k] = entry(J, lp, M && M.p[k], chg ? boardRev : 0, tv[k]);
          if (boardRev && !chg) nm.p[k].rev = boardRev;
        }
        // the photo and its look
        {
          const J = S.parts.photo, lp = LP && LP.parts.photo;
          if (J && held.photo) nm.p.photo = M && M.p.photo ? M.p.photo : { hold: 1, h: lp ? lp.h : '-', seen: arr(J.main) };
          else if (J) {
            let rev = 0;
            if (!lp || lp.h !== J.main.h) rev = J.main.h === '-' ? del(`media:${b}:background`) : put(`media:${b}:background`, 'media', clone(photos[uid]));
            const ref = J.main.src === 'local' ? (M && M.p.photo && M.p.photo.h === J.main.h ? M.p.photo.ref : undefined) : J.main.ref;
            const keep = M && M.p.photo && M.p.photo.h === J.main.h && M.p.photo.put ? { put: M.p.photo.put } : {};
            nm.p.photo = entry(J, lp, M && M.p.photo, rev, undefined, Object.assign(ref ? { ref } : {}, keep));
          } else if (M && M.p.photo) nm.p.photo = M.p.photo;
          const JL = S.parts.photoLook, ll = LP && LP.parts.photoLook;
          if (JL && !held.photoLook) {
            let rev = 0;
            if (!ll || ll.h !== JL.main.h) rev = JL.main.h === NULL_H ? del(`media:${b}:background-look`) : put(`media:${b}:background-look`, 'media', clone(tv.photoLook));
            nm.p.photoLook = entry(JL, ll, M && M.p.photoLook, rev, tv.photoLook);
          } else if (M && M.p.photoLook) nm.p.photoLook = M.p.photoLook;
        }
        // ---- its windows
        const tScale = size.scale, lScale = LP ? LP.scale : tScale;
        const wins = sortBy(Array.from(new Set(Array.from(S.wins.keys()).concat(LP ? Array.from(LP.wins.keys()) : []))), x => x);
        const shownW = sh.wins.get(uid) || new Set();
        const used = new Map(), useN = (wg, n2) => { if (!used.has(wg)) used.set(wg, new Set()); used.get(wg).add(n2); };
        // (from PIN_N: a page window that shows a pin. The file's number only on the same side of PIN_N, and free.)
        const freeN = (wg, want, from = 1) => { const s = used.get(wg) || new Set(); let k = want && !s.has(want) && (from === PIN_N ? want >= PIN_N : want < PIN_N) ? want : from; while (s.has(k)) k++; useN(wg, k); return k; };
        const pinOf = (SW, LW) => (SW && SW.parts.pin ? valOf(SW.parts.pin.main, LW && LW.parts.pin) : LW ? LW.parts.pin.val : null);
        const zBase = o.zTop ? o.zTop(uid) : 1;
        let zk = 0;
        const targets = [];
        for (const wid of wins) {
          const SW = S.wins.get(wid), LW = LP && LP.wins.get(wid), mw0 = M && M.w[wid];
          const busy = !!LW && !LP.gone && !(M && M.gone) && holdW.has(`${b}:${LW.ikey}`);   // (a page coming back isn't shown: nothing in it is busy)
          if (busy) {   // all its parts keep this device's version (and the round is owed, if the merge would change it)
            useN(LW.widgetId, LW.n); if (mw0) nm.w[wid] = mw0;
            if (!SW || !shownW.has(wid) || WIN_PARTS.some(k => SW.parts[k] && (SW.parts[k].main.src !== 'local' || SW.parts[k].pending.length)) || ['data', 'conf'].some(k => bring(LW.parts[k].val) !== LW.parts[k].val)) { if (!restful.has(`${b}:${LW.ikey}`)) sum.held++; }
            continue;
          }
          if (!SW) {
            if (LW && !LP.gone && (mode !== 'take' || pins) && !(M && M.gone)) { useN(LW.widgetId, LW.n); if (mw0) nm.w[wid] = mw0; continue; }   // (a pin the folder doesn't have is kept, a take too)
            if (LW) { for (const k of ['inst', 'data', 'conf']) del(LW.keys[k]); pageChanged = true; }   // (here only: the folder never had it)
            continue;
          }
          if (!shownW.has(wid)) {
            if (LW && histFailed.has(uid) && !LP.gone) { useN(LW.widgetId, LW.n); if (mw0) nm.w[wid] = mw0; sum.held++; continue; }   // waits for a Board history version
            if (LW) {
              for (const k of ['inst', 'data', 'conf']) del(LW.keys[k]);
              pageChanged = true;
              // (a pinned window closed elsewhere that held nothing of its own is quiet; a pin removed is no risk either: it
              // goes to Recently unpinned, see Link)
              if (!pins && LW.parts.pin.val && LW.parts.data.val === null && LW.parts.conf.val === null) for (const k of ['inst', 'data', 'conf']) pinClosed.add(LW.keys[k]);
              else if (!pins) sumP.risky = true;
              if (pins && !isImage(wid)) wids.add(wid);
              if (!LP.gone) { acc.applied.push(SW.exists.main); if (mw0 && mw0.p.exists) acc.replaced.push(mw0.p.exists.v); }
            }
            // (one shown beside a deletion that had seen every edit of it too, see shown: as a deletion at the joined
            // vector, which replaces the shown version)
            nm.wgone[wid] = tomb(SW.exists, SW.cover, M && M.wgone && M.wgone[wid]);
            continue;
          }
          // (a window new here whose picture isn't here yet waits, whole: it comes with its picture)
          const Jd = SW.parts.data;
          if (!LW && Jd && [Jd.main].concat(Jd.also || []).some(v => v.src !== 'local' && full(v.val, v.h) === undefined)) { if (mw0) nm.w[wid] = mw0; sum.held++; sum.pics++; if (pins) pinWait.add(wid); continue; }
          // (a window whose pin waits: every part keeps this device's version, and one new here waits with it, so it never
          // shows empty)
          if (!pins && pinWait.has(pinOf(SW, LW))) { if (LW) useN(LW.widgetId, LW.n); if (mw0) nm.w[wid] = mw0; sum.held++; sum.pics++; continue; }
          if (LW) useN(LW.widgetId, LW.n);
          targets.push({ wid, SW: Object.assign({}, SW, { parts: Object.assign({}, SW.parts) }), LW, mw0 });
        }
        // the windows that show: their values, at this page's scale
        for (const T of targets) {
          const { SW, LW } = T, t = T.t = {}, wg = SW.ident.widgetId;
          T.widgetId = LW ? LW.widgetId : wg;
          T.n = LW ? LW.n : freeN(wg, SW.ident.n, !pins && pinOf(SW, null) ? PIN_N : 1);
          T.ikey = `${T.widgetId}:${T.n}`;
          for (const k of WIN_PARTS) {
            const J = SW.parts[k], lp = LW && LW.parts[k];
            // (a window's language no device has a version of is English, Rule 1: a take, whose folder's board replaces
            // this device's, puts it back to English; otherwise it is this device's own)
            // (the same for a page window's pin; a pin keeps this device's language, in every mode)
            if (!J) { t[k] = (k === 'language' || k === 'pin') && mode === 'take' && !pins ? null : lp ? lp.val : k === 'rect' ? { rect: normRect(null), maximized: false } : k === 'open' ? false : null; continue; }
            if (histFailed.has(uid) && J.clash && J.main.src !== 'local') { (T.held || (T.held = {}))[k] = true; t[k] = lp ? lp.val : null; sum.held++; continue; }
            if (k === 'data' && isLater(T.widgetId) && J.pending.length) {   // Timer, Chance, Traffic light: the later state wins
              SW.parts.data = Object.assign({}, J, { main: Object.assign({}, J.main, { vv: J.pending.reduce((a, v) => vjoin(a, v.vv), J.main.vv) }), pending: [], copy: [] });
            }
            if (k === 'data' && J.also) {   // (its bookmarks from both: a version of its own, the same on every device. took: whose change it is, for the message)
              // (whole, with the images they show: one not here yet, and this device's stays until it is)
              const all = [J.main].concat(J.also).map(v => (v.src === 'local' ? (lp ? lp.val : null) : full(v.val, v.h)));
              if (all.includes(undefined)) { (T.held || (T.held = {})).data = true; t.data = lp ? lp.val : null; sum.held++; sum.pics++; continue; }
              const val = joinMarks(all[0], all.slice(1));
              if (val) SW.parts.data = Object.assign({}, J, { main: Object.assign(nv(J.main.vv, now), { h: partH('data', val, 1, H), src: 'plan', val, has: true }), took: [J.main].concat(J.also).filter(v => v.src !== 'local') });
            }
            const J2 = SW.parts[k];
            t[k] = valOf(J2.main, lp);
            if (k === 'data') {   // (its pictures put back: this device's own content if it is the same; one not here yet: this device's content stays, and the round is owed)
              const f = lp && lp.h === J2.main.h ? lp.val : full(t.data, J2.main.h);
              if (f === undefined) { (T.held || (T.held = {})).data = true; t.data = lp ? lp.val : null; sum.held++; sum.pics++; } else t.data = f;
            }
            // (its images put back. In Chrome that's the same version, whose fingerprint they aren't in. In a folder it's a
            // change of this device's, as old as the one it mends, so every other device gets them)
            if ((k === 'data' || k === 'conf') && !(T.held && T.held[k])) {
              if (lp && lp.h === J2.main.h) { t[k] = lp.skipped ? lp.val : bring(lp.val); if (t[k] !== lp.val) (T.brought || (T.brought = {}))[k] = true; }
              else if (J2.main.src !== 'local') {
                const m = mend(t[k]);
                if (m !== t[k] && !H.bare) SW.parts[k] = Object.assign({}, J2, { main: Object.assign(nv(J2.main.vv, J2.main.t), { h: partH(k, m, 1, H), src: 'plan', val: m, has: true }), took: J2.took || [J2.main] });
                t[k] = m;
                pool.learn(m);
              }
            }
            if (k === 'rect') {
              const sc = J2.main.src === 'local' || J2.main.src === 'pending' ? lScale : fin(J2.main.scale, tScale);
              const v = t.rect || { rect: normRect(null), maximized: false };
              t.rect = Math.abs(sc - tScale) < 1e-9 ? { rect: normRect(v.rect), maximized: !!v.maximized } : { rect: H.scaleRect(normRect(v.rect), sc / tScale), maximized: !!v.maximized };
            }
          }
          T.exists = SW.exists.main;
          if (SW.exists.main.h !== '1' && !isImage(T.wid)) sumP.risky = true;
        }
        if (pins) for (const T of targets) pinVals.set(T.wid, T.t.data);
        // copies: a version that lost, kept beside its window (made by its author, or by anyone once the author is idle or gone)
        const copies = [];
        for (const T of targets) {
          const J0 = T.SW.parts.data;
          if (!J0 || !J0.copy || !J0.copy.length || isLater(T.widgetId) || (T.held && T.held.data)) continue;
          const J = T.SW.parts.data = Object.assign({}, J0);
          for (const Pv of sortBy(J0.copy || [], v => `${v.by}:${nOf(v)}`)) {
            const cw = copyWid(T.wid, Pv);
            // already made (here or elsewhere), or the same edit under another counter (a device that lost its ledger
            // stamped it again): already kept
            const same = W2 => { const lb = W2.parts.label, lw = LP && LP.wins.get(W2.wid); return lb && sameLabel(valOf(lb.main, lw && lw.parts.label), T.wid, Pv); };
            const made = S.wins.has(cw) || copies.some(c => c.wid === cw || (c.T.wid === T.wid && c.P.by === Pv.by && c.P.t === Pv.t)) || Array.from(S.wins.values()).some(same);
            const val0 = made ? null : Pv.src === 'local' ? (T.LW ? T.LW.parts.data.val : null) : full(Pv.val, Pv.h);
            if (val0 === undefined) { sum.held++; sum.pics++; T.noPic = true; continue; }   // (its picture isn't here yet: the copy waits, still pending)
            // (its copy is there now: the version joins the window's own, so no device finds that clash again)
            J.main = Object.assign({}, J.main, { vv: vjoin(J.main.vv, Pv.vv) });
            J.pending = J.pending.filter(x => x !== Pv);
            if (made) continue;
            const val = T.widgetId === 'task-timer' ? pauseTask(val0, Pv.t) : val0;
            copies.push({ wid: cw, T, P: Pv, val });
            sumP.clashes.push({ wid: T.wid, widgetId: T.widgetId, mine: Pv.by === dev || J.main.by === dev, devs: [J.main.by, Pv.by] });
            sumP.risky = true;
            if (Pv.by === dev) undo.swaps.push({ page: uid, wid: T.wid, copyWid: cw, t: J.main.t });   // (t: the other device's version's time, for the copy's label after a swap)
          }
          delete J.copy;
        }
        // Content of its own on a window that shows a pin (an older release's typing, this device's own unseen typing
        // before the pin arrived, or an older tab's): it goes into a copy window beside it, a regular one with the copy
        // label of the version's device, whose wid comes from that version, so every device makes the same one, once.
        // The window's own content and config then get a version, null, built on it, so no device finds that clash again.
        // (The Timer, Chance, and Traffic Light make no copy: the pin's state is the later one. A Mini Browser makes one
        // only for bookmarks its pin lacks.)
        for (const T of targets) {
          if (pins || !T.t.pin) continue;
          // (its content's picture isn't here yet: its settings wait for it. A copy of them alone would take the copy's wid, and
          // no device would then keep the content)
          if (T.held && T.held.data) continue;
          const own = ['data', 'conf'].filter(k => T.SW.parts[k] && T.t[k] !== null && T.t[k] !== undefined && !(T.held && T.held[k]));
          if (!own.length) continue;
          const V = T.SW.parts[own[0]].main, cw = copyWid(T.wid, V);
          const kept = joins(T.widgetId) ? own.includes('data') && !!joinMarks(pinVals.get(T.t.pin), [T.t.data]) : !isLater(T.widgetId);
          if (kept && !S.wins.has(cw) && !(LP && LP.wins.has(cw)) && !copies.some(c => c.wid === cw)) {
            copies.push({ wid: cw, T, P: V, val: own.includes('data') ? (T.widgetId === 'task-timer' ? pauseTask(T.t.data, V.t) : T.t.data) : null, conf: own.includes('conf') ? T.t.conf : null, own: true });
            sumP.clashes.push({ wid: T.wid, widgetId: T.widgetId, mine: V.by === dev, devs: [V.by], pin: T.t.pin });
            sumP.risky = true;
          }
          for (const k of own) {
            const J = T.SW.parts[k];
            T.SW.parts[k] = { main: Object.assign(nv(J.main.vv, now), { h: NULL_H, src: 'plan', val: null, has: true }), pending: J.pending || [], clash: false };
            T.t[k] = null;
          }
        }
        // (a version whose copy waits for its author, or for its author to be idle: the round is owed)
        for (const T of targets) if (T.SW.parts.data && T.SW.parts.data.pending.length && !isLater(T.widgetId)) { sum.held++; if (T.noPic) sum.pics++; }
        // one window only (21Sketch...): the earliest stays open
        const singles = new Map();
        for (const T of targets) if (T.t.open && isSingle(T.widgetId)) { if (!singles.has(T.widgetId)) singles.set(T.widgetId, []); singles.get(T.widgetId).push(T); }
        for (const list of singles.values()) {
          if (list.length < 2) continue;
          list.sort((a, c) => fin(a.SW.ident.createdAt != null ? a.SW.ident.createdAt : a.LW && a.LW.createdAt, 0) - fin(c.SW.ident.createdAt != null ? c.SW.ident.createdAt : c.LW && c.LW.createdAt, 0) || (a.wid < c.wid ? -1 : 1));
          for (const T of list.slice(1)) {
            T.t.open = false;
            const J = T.SW.parts.open;
            T.SW.parts.open = { main: Object.assign(nv(J ? J.main.vv : {}, now), { h: hj(false), src: 'plan' }), pending: [], clash: false };
          }
        }
        const movedThere = ({ SW, LW }) => SW.parts.rect && SW.parts.rect.main.src !== 'local' && LW && LW.parts.rect.h !== SW.parts.rect.main.h;
        // Which window is in front is no change of its own: it's in no version, and nobody's file is written for it. It comes
        // along with one. The page takes the order of the device whose change, the latest this round brings, it takes. A
        // window that device hasn't heard of stays in front of the rest, but not of one it opened or moved. While a window here
        // waits, one typed in, say, the order waits for a later change: the others would go over it. (o.live: two live devices
        // say their order as it changes, and a file's can be older.)
        const waits = !!LP && Array.from(LP.wins.values()).some(W2 => W2.parts.open.val && shownW.has(W2.wid) && !targets.some(T => T.wid === W2.wid));
        if (!pins && !o.live && S.zs && !waits) {
          let from = null;
          for (const T of targets) for (const k of WIN_PARTS) {
            const J = T.SW.parts[k], v = J && (J.main.src === 'plan' && J.took ? J.took[0] : J.main);
            if (v && S.zs.has(v.src) && !(T.held && T.held[k]) && (!T.LW || T.LW.parts[k].h !== v.h) && (!from || v.t > from.t || (v.t === from.t && v.src > from.src))) from = v;
          }
          const theirs = from && S.zs.get(from.src), open = theirs ? targets.filter(T => T.t.open) : [], at = T => (T.LW && T.LW.parts.open.val ? T.LW.z : 1e9);
          const known = open.filter(T => theirs.has(T.wid)).sort((a, c) => theirs.get(a.wid) - theirs.get(c.wid) || at(a) - at(c)), mine = open.filter(T => !theirs.has(T.wid)).sort((a, c) => at(a) - at(c));
          const top = T => mine.length > 0 && (!T.LW || !T.LW.parts.open.val || movedThere(T));
          const order = known.filter(T => !top(T)).concat(mine, known.filter(top));
          let z = 0;
          for (const T of order) z = T.z = T.LW && T.LW.z > z ? T.LW.z : z + 1;
        }
        // write them
        for (const T of targets) {
          const { SW, LW, mw0, t } = T, mw = { ikey: T.ikey, p: {} };
          const created = !LW;
          const ident = SW.ident || {};
          const ch = k => SW.parts[k] && !(T.held && T.held[k]) && (!LW || !sameJSON(LW.parts[k].val, t[k]));
          const reopened = LW && t.open && !LW.parts.open.val;
          let z = LW ? LW.z : zBase + zk++;
          if (LW && (movedThere(T) || reopened)) z = zBase + zk++;
          if (T.z !== undefined) z = T.z;
          if (pins) z = 0;   // (a pin is never open)
          let instRev = 0;
          // (its language, pin, or name changed)
          const chLang = !!LW && NULL_PARTS.some(k => (LW.parts[k].val || null) !== (t[k] || null));
          if (created || ch('rect') || ch('open') || ch('label') || chLang || z !== (LW && LW.z)) {
            const iv = Object.assign(LW ? clone(LW.inst) || {} : {}, { widgetId: T.widgetId, n: T.n, open: !!t.open, rect: t.rect.rect, z, maximized: !!t.rect.maximized,
              createdAt: LW ? LW.createdAt : fin(ident.createdAt, now), wid: T.wid, copyOf: t.label || null });
            if (t.language) iv.language = t.language; else delete iv.language;
            if (t.pin && !pins) iv.pin = t.pin; else delete iv.pin;
            if (t.name && pins) iv.name = t.name; else delete iv.name;
            instRev = put(keyOf('inst', b, T.ikey), pins ? 'pin' : 'inst', iv);
          }
          const keys = { data: keyOf('data', b, T.ikey), conf: keyOf('conf', b, T.ikey) };
          const revs = { rect: instRev, open: instRev, label: instRev, language: instRev, pin: instRev, name: instRev };
          for (const k of ['data', 'conf']) {
            const J = SW.parts[k], lp = LW && LW.parts[k];
            if (!J || (T.held && T.held[k]) || (lp && lp.h === J.main.h && !(T.brought && T.brought[k])) || (!lp && J.main.h === NULL_H)) continue;
            if (lp && lp.skipped && J.main.src === 'local') continue;
            revs[k] = J.main.h === NULL_H ? del(keys[k]) : put(keys[k], pins ? { data: 'pdata', conf: 'pconf' }[k] : k, clone(t[k]));
          }
          if (pins && !isImage(T.wid) && (created || instRev || revs.data || revs.conf)) wids.add(T.wid);
          for (const k of WIN_PARTS) {
            const J = SW.parts[k];
            // (a window new here whose settings aren't in the file, since they hold a picture: they're on their device, so only
            // settings chosen here count, never this window's lack of any)
            if (!J) { if (mw0 && mw0.p[k]) mw.p[k] = mw0.p[k]; else if (created && k === 'conf') mw.p[k] = { hold: 1, h: NULL_H }; continue; }
            // (held with no entry of its own yet: a change made here meanwhile is made on what this device shows, so it
            // doesn't include the version held back, which it never showed (no seen, unlike a photo's hold))
            if (T.held && T.held[k]) { mw.p[k] = mw0 && mw0.p[k] ? mw0.p[k] : { hold: 1, h: LW ? LW.parts[k].h : NULL_H }; continue; }
            const lp = LW && LW.parts[k], changedHere = !lp || lp.h !== J.main.h;
            const took = J.took || (J.main.src !== 'local' && J.main.src !== 'plan' ? [J.main] : []);
            if (changedHere && took.length) { acc.applied.push(...took); if (mw0 && mw0.p[k] && mw0.p[k].v) acc.replaced.push(mw0.p[k].v); }
            if (changedHere || (k === 'rect' && ch('rect'))) pageChanged = true;
            const wrote = changedHere || (k === 'rect' && ch('rect')) ? revs[k] || 0 : 0;
            // (a window's language with no version here, Rule 1: as if it had no entry, so the English the record held
            // is still found to be an old value when a tab that hadn't seen this write saves it)
            const oldE = mw0 && mw0.p[k] && (mw0.p[k].v || !NULL_PARTS.includes(k)) ? mw0.p[k] : null;
            mw.p[k] = entry(J, lp, oldE, wrote, t[k]);
            if (!wrote) mw.p[k].rev = revs[k] > 0 ? revs[k] : lp ? lp.rev : 0;
            if (k === 'rect') {   // a place converted to this page's scale may round to another fingerprint: noted, so it isn't taken for a move
              const lh = wrote ? partH('rect', t.rect, tScale, H) : lp && lp.h !== J.main.h ? lp.h : mw0 && mw0.p.rect && mw0.p.rect.lh;
              if (lh && lh !== J.main.h) mw.p.rect.lh = lh;
              const s1 = wrote ? s1Of(t.rect, tScale, H) : mw0 && mw0.p.rect && mw0.p.rect.s1 && mw0.p.rect.h === J.main.h ? mw0.p.rect.s1 : lp ? s1Of(lp.val, lScale, H) : null;
              if (s1) mw.p.rect.s1 = s1;
              // (the page's scale changed here: the place was written at the new one. A tab that hadn't seen it, writing back
              // the place it showed, in the old scale's coordinates, is found by its fingerprint at the old scale: prevSc)
              if (wrote && lp && Math.abs(lScale - tScale) > 1e-9) Object.assign(mw.p.rect, { applied: wrote, prevSc: lScale, val: clone(t.rect) }, mw.p.rect.prevH ? {} : { prevH: lp.h, prevV: (mw0 && mw0.p.rect && mw0.p.rect.v) || mw.p.rect.v });
            }
          }
          mw.p.exists = { h: '1', v: arr(T.exists), rev: instRev || (LW ? LW.parts.rect.rev : 0) };
          nm.w[T.wid] = mw;
          if (created) {
            pageChanged = true;
            if (SW.exists.main.src !== 'local') { acc.applied.push(SW.exists.main); sumP.risky = sumP.risky || (!isImage(T.wid) && !!(M && M.wgone && M.wgone[T.wid])); }
            if (t.label && t.label.from !== dev) {
              const orig = S.wins.get(t.label.wid), od = orig && orig.parts.data;
              sumP.clashes.push({ wid: t.label.wid, widgetId: T.widgetId, mine: !!(od && od.main.by === dev), devs: [od ? od.main.by : '', t.label.from], arrived: true });
              undo.skip.push(keyOf('inst', b, T.ikey), keys.data, keys.conf);
            }
          }
        }
        for (const c of copies) {
          // (a copy pin, a clash on a pin's content: closed, at the original's size, with its name. A copy of a page window
          // never shows a pin, nor takes a number from PIN_N.)
          const T = c.T, n2 = freeN(T.widgetId), ik = `${T.widgetId}:${n2}`, near = T.t.rect.rect;
          let rect = pins ? clone(near) : o.place ? o.place(uid, clone(near), clone(near)) : { x: near.x + 32, y: near.y + 32, w: near.w, h: near.h };
          rect = normRect(rect);
          const over = Math.min(rect.x + rect.w, near.x + near.w) - Math.max(rect.x, near.x) > 0.5 && Math.min(rect.y + rect.h, near.y + near.h) - Math.max(rect.y, near.y) > 0.5;
          const origZ = T.LW ? T.LW.z : zBase;
          const label = { wid: T.wid, from: c.P.by, name: nameOf(c.P.by), at: c.P.t };
          const iv = { widgetId: T.widgetId, n: n2, open: !pins, rect, z: pins ? 0 : over ? Math.max(0, origZ - 1) : zBase + zk++, maximized: false, createdAt: fin(c.P.t, now), wid: c.wid, copyOf: label };
          const lang = normLang(T.t.language);   // (in the original window's language)
          if (lang) iv.language = lang;
          const name = pins ? normName(T.t.name) : null;
          if (name) iv.name = name;
          const instRev = put(keyOf('inst', b, ik), pins ? 'pin' : 'inst', iv);
          const val = mend(c.val), conf = mend(c.own ? c.conf : T.t.conf), dataH = partH('data', val, 1, H);
          const dataRev = val === null ? 0 : put(keyOf('data', b, ik), pins ? 'pdata' : 'data', clone(val));
          const confRev = conf === null || conf === undefined ? 0 : put(keyOf('conf', b, ik), pins ? 'pconf' : 'conf', clone(conf));
          if (pins) wids.add(c.wid);
          // (its parts' versions are the copy's own: made by "the copy", a key from its wid that no device has (14
          // characters, a device's are 12), with the copied version's counter and time. So a copy made by the author and
          // one made by a fallback device are one, whatever else each had joined into that version, and no change that
          // never saw the copy, even its author's, is taken to include it or to come after it)
          const cby = copyBy(c.wid);
          const cv = arr({ by: cby, vv: { [cby]: Math.max(1, nOf(c.P)) }, t: c.P.t, u: false });
          const mk = (h, val, rev) => Object.assign({ h, v: cv, rev }, rev > 0 ? { applied: rev, val: clone(val === undefined ? null : val) } : {});
          nm.w[c.wid] = { ikey: ik, p: {
            exists: mk('1', true, instRev), rect: Object.assign(mk(partH('rect', { rect, maximized: false }, tScale, H), null, instRev), { s1: s1Of({ rect, maximized: false }, tScale, H) }), open: pins ? mk(FALSE_H, false, instRev) : mk(TRUE_H, true, instRev),
            label: mk(hj(label), label, instRev), conf: mk(partH('conf', conf === undefined ? null : conf, 1, H), conf, confRev), data: mk(dataH, val, dataRev) } };
          if (lang) nm.w[c.wid].p.language = mk(hj(lang), lang, instRev);   // (none for English: Rule 1)
          if (name) nm.w[c.wid].p.name = mk(hj(name), name, instRev);
          pageChanged = true;
        }
        for (const [wid, T0] of Object.entries((M && M.wgone) || {})) if (!nm.w[wid] && !nm.wgone[wid] && !S.wins.has(wid)) nm.wgone[wid] = T0;
        // (a copy's versions are by "the copy", no device: they are credited to the device whose file brought them)
        const devsHere = Array.from(new Set(acc.applied.map(v => (DEV_RE.test(v.by) ? v.by : v.src)).filter(d => d !== dev && DEV_RE.test(d || ''))));
        // (at: when it was merged here, for "shown since"; t: when the newest of those changes was made, to say)
        // (a page whose only changes are pinned windows closed elsewhere gets no note; nor does the pins' page)
        const onlyPinsClosed = !pins && curW.size > 0 && Array.from(curW).every(k => pinClosed.has(k));
        curW = null;
        if (pageChanged && !pins && !onlyPinsClosed && uid !== o.pageShown && LP && !LP.gone && devsHere.length) {
          const t = Math.max(fin(nm.quiet && nm.quiet.t, 0), ...acc.applied.filter(v => v.by !== dev).map(v => fin(v.t, 0)));
          nm.quiet = { from: Array.from(new Set(((nm.quiet && nm.quiet.from) || []).concat(devsHere))), at: now, t: t || now }; sumP.quiet = true;
        }
        setMine(uid, nm);
        if (!pins) sp.order[b] = [fin(tv.pos, 0), uid];
        // the summary of this page
        sumP.name = typeof tv.name === 'string' ? tv.name : 'Page 1';
        if (onlyPinsClosed) sumP.onlyPinsClosed = true;
        if (pins) sumP.wids = Array.from(wids);
        sumP.changed = sumP.changed || pageChanged;
        devsHere.forEach(d => from.add(d));
        sumP.from = devsHere;
        if (acc.applied.length) { sumP.undone = acc.applied.every(v => v.u); sumP.mineUndone = acc.replaced.length > 0 && acc.replaced.every(v => v[0] === dev); }
        const NJ = S.parts.name;
        if (NJ && NJ.clash && NJ.mine && NJ.main.src !== 'local' && !held.name && oldName !== tv.name) sumP.renamed = { name: tv.name, by: NJ.main.by };
        if ((S.parts.photo && !held.photo && LP && LP.parts.photo.h !== '-' && LP.parts.photo.h !== S.parts.photo.main.h) ||
          ['name', 'look', 'size', 'pos', 'photoLook'].some(k => S.parts[k] && S.parts[k].clash && S.parts[k].main.src !== 'local' && !held[k]) ||
          targets.some(T => !isImage(T.wid) && WIN_PARTS.some(k => T.SW.parts[k] && T.SW.parts[k].clash && T.SW.parts[k].main.src !== 'local')) ||
          // (emptied: not the Pin… of a window, which takes its content into the pin in the same change)
          targets.some(T => T.LW && T.LW.parts.data.val !== null && T.t.data === null && !(!T.LW.parts.pin.val && T.t.pin))) sumP.risky = true;
        if (!sumP.changed && !sumP.deleted) delete sum.pages[uid];
      }
      sum.from = Array.from(from);
      // the theme, accent and text style: another device's change is written to settings (a patch of those keys only),
      // and said (sum.style: [{by, theme, accent, letters, accentColor}], by device; not when joining or switching to the
      // folder's board, which nobody has just changed). With no version anywhere, this device's own is only noted. A
      // version nobody chose (t 0: a default an empty folder was set up with) is nobody's change: it is never said, and it
      // never replaces a value this device had before it synced that part (no version here: a smartboard that joined on
      // 2026.11.16-4 keeps its own text style until one is chosen on any device).
      const style = {};
      for (const k of STYLE_PARTS) {
        const J = state.style && state.style[k], lp = local.style && local.style[k], E = (L.sync.style || {})[k];
        if (!J || !lp) { if (E || lp) style[k] = E || { h: lp.h }; continue; }
        if (J.main.src !== 'local' && J.main.h !== lp.h && J.main.has) {
          const none = !fin(J.main.t, 0);
          if (none && !(E && E.v) && mode !== 'join' && mode !== 'take') { style[k] = { h: lp.h }; continue; }
          (sp.set || (sp.set = {}))[k] = J.main.val;
          if (mode === 'join' || mode === 'take' || none) { style[k] = { h: J.main.h, v: arr(J.main) }; continue; }
          let said = sum.style.find(x => x.by === J.main.by);
          if (!said) sum.style.push(said = { by: J.main.by });
          said[k] = J.main.val;
        }
        style[k] = { h: J.main.h, v: arr(J.main) };
      }
      L.sync.style = style;
      const peers = Object.assign({}, L.sync.peers);
      for (const p of state.peers) {
        const was = peers[p.dev] || {};
        peers[p.dev] = Object.assign({}, was, { seq: Math.max(fin(was.seq, 0), fin(p.seq, 0)), name: p.name, at: p.at, left: p.left || null, missingSince: 0,
          changedAt: fin(p.seq, 0) > fin(was.seq, 0) ? now : fin(was.changedAt, now) });
      }
      const changedAny = Object.values(sum.pages).some(x => x.changed || x.deleted) && sum.from.length;
      L.sync = Object.assign(L.sync, { ctr: Math.max(fin(L.sync.ctr, 0), n), maxSeen: Math.max(fin(L.sync.maxSeen, 0), fin(state.maxSeen, 0)), peers,
        last: changedAny ? { dev: sum.from[0], name: nameOf(sum.from[0]), at: now } : L.sync.last || null, mode: null, first: false });
      const rr = records(L);
      return { writes: Array.from(W.values()), ifRev, settings: stored => patchSettings(stored, sp), settingsPatch: sp,
        ledger: { put: rr.put, del: rr.del }, sync: L.sync, next: L, summary: sum, undo };
    }

    // ---- the device file: this device's whole board as an all-pages backup (Import opens it), with each part's version.
    // Its pictures are named, not held (m.pic: a picture's file in Photos, see slim; without it, a stand-in name: the
    // file's parts fingerprint doesn't depend on the names). Returns {obj, partsH, pics: the files it names}.
    // For Chrome (local's H.bare), no picture is in the file, nor anything of the images in Mine: each content goes without
    // the images it carries. A picture anywhere else in a content is named, whatever its size, so its window waits on every
    // other device. One deeper than slim looks keeps the whole window out of the file, which deletes nothing. Settings that
    // hold one have no version in the file.
    // m.whole, for the other device in Live sync (section 13f): a file with every picture and image, as a folder's, from a
    // device in Chrome too. Its reader may keep either kind of fingerprint, so vh.data is of the whole content, and vh.bare
    // of the content without b21pics where a picture of another kind keeps its reader from working that one out. It also
    // gives boardH: the board alone, whoever's file it is, by the fingerprints without images, and whatever number each
    // device gives a window. Two live devices with the same one have nothing to tell each other.
    function encode(ledger0, local, m = {}) {
      const H = local.H, chrome = H.bare && !m.whole, whole = H.bare && !!m.whole, pages = [], goneP = [], goneW = [], canon = [], named = [];
      const alone = [], imaged = val => isObj(val) && 'b21pics' in val, more = val => (refsIn(bare(val)) || ['']).length > 0;   // (more: a picture that isn't one of b21pics is named in it)
      const bareH = lp => (H.bare || !imaged(lp.val) ? lp.h : hj(bare(lp.val)));
      const lean = val => (chrome ? bare(val) : val), shows = val => chrome && /data:(?:image\/|application\/pdf)/i.test(JSON.stringify(val));
      let lacking = false;   // (a content in it names an image it doesn't carry)
      const pic = typeof m.pic === 'function' ? m.pic : ((s, small) => (picType(s, small ? 0 : undefined) ? '-' : ''));
      // The pins: a pinned block once the ledger has a version of their page (sync.v 3), and only then a window's pin.
      const PM = ledger0.mine[PIN_UID], PP = local.pages.get(PIN_UID), withPins = !!(PM && !PM.gone && PM.p && PM.p.exists && PM.p.exists.v && PP) &&
        (!chrome || Array.from(PP.wins.keys()).concat(Object.keys(PM.wgone || {})).some(wid => !isImage(wid)));
      // A window's instance in the file, with its parts' versions (also a pin's, on the pins' page).
      const instOf = (P, W, mw, kept) => {
        const iv = { exists: mw.p.exists.v }, i = { widgetId: W.widgetId, instance: W.n, wid: W.wid, open: W.parts.open.val, maximized: W.parts.rect.val.maximized, z: W.z,
          rect: W.parts.rect.val.rect, createdAt: W.createdAt };
        if (W.parts.label.val) i.copyOf = W.parts.label.val;
        if (W.parts.language.val) i.language = W.parts.language.val;
        if (withPins && P.pins && W.parts.name.val) i.name = W.parts.name.val;
        if (withPins && !P.pins && W.parts.pin.val) i.pin = W.parts.pin.val;
        for (const k of WIN_PARTS) if ((withPins || (k !== 'pin' && k !== 'name')) && mw.p[k] && mw.p[k].v && !W.parts[k].skipped && kept(mw.p[k], W.parts[k])) iv[k] = mw.p[k].v;
        if (mw.p.rect && mw.p.rect.lh && W.parts.rect.h === mw.p.rect.lh) i.vh = { rect: mw.p.rect.h };   // (the place converted from another scale: still that version)
        if (iv.conf && chrome && (slim(lean(W.parts.conf.val), () => '-', true, true) || shows(lean(W.parts.conf.val)))) delete iv.conf;
        if (iv.conf) i.config = lean(W.parts.conf.val);
        if (iv.data) {   // (its pictures named: beside them, the fingerprint of the content with them in it)
          const val = lean(W.parts.data.val), sl = slim(val, pic, true, chrome || W.widgetId === IMAGES);
          i.data = sl ? sl.val : val;
          if (shows(i.data)) return null;
          if (sl) { i.vh = Object.assign({}, i.vh, { data: whole && imaged(val) ? W.parts.data.whole || hj(val) : W.parts.data.h }, m.whole && imaged(val) && more(sl.val) ? { bare: bareH(W.parts.data) } : {}); named.push(...sl.files); }
        }
        i.v = iv;
        const pend = mw.p.data && mw.p.data.pending;
        if (iv.data && pend && pend.length) {
          i.pending = { data: pend.map(q => {
            // (whole: with the images kept beside it. Not where it names a picture that isn't here: its fingerprint with both can't be worked out)
            const val = whole && !more(q.val) ? withPics(q.val, q.pics || {}) : whole ? bare(q.val) : lean(q.val), sl = slim(val, pic, true, chrome || W.widgetId === IMAGES), r = sl ? sl.files : refsIn(val) || [];   // (one from another device may name its pictures already)
            named.push(...r);
            return r.length ? Object.assign({ v: q.v, val: sl ? sl.val : val, h: whole && imaged(val) ? hj(val) : q.h }, m.whole && sl && imaged(val) && more(sl.val) ? { bare: H.bare ? q.h : hj(bare(val)) } : {}) : { v: q.v, val };
          }).filter(q => !shows(q.val)) };
          if (!i.pending.data.length) delete i.pending;
        }
        lacking = lacking || (chrome && [i.data, i.config].concat(i.pending ? i.pending.data.map(q => q.val) : []).some(v => imagesOf(v).length > 0));
        return i;
      };
      // (what the parts fingerprint covers of a window: each part's fingerprint and version, not its value again. Its
      // language only once it has a version, and its pin or name too: otherwise 2026.11.27-1's, Rule 2)
      // (whole: not the fingerprint that has the images in it, so getting one from the live device is nothing to tell it)
      const vhOf = i => (!i.vh || !whole ? i.vh || 0 : i.vh.rect ? { rect: i.vh.rect } : 0);
      const boardOf = (P, i) => { const W2 = P.wins.get(i.wid); return [i.wid, i.widgetId, i.createdAt, WIN_PARTS.map(k => (!i.v[k] ? 0 : k === 'data' || k === 'conf' ? bareH(W2.parts[k]) : W2.parts[k].h)), i.v, (i.vh && i.vh.rect) || 0, i.pending ? i.pending.data.map(q => q.v) : 0]; };
      const canonOf = (P, i) => { const W2 = P.wins.get(i.wid); return [i.wid, i.widgetId, i.instance, i.createdAt, (i.v.pin || i.v.name ? WIN_PARTS : i.v.language ? WIN_LANG : WIN_BACK).map(k => (i.v[k] ? W2.parts[k].h : 0)), i.v, vhOf(i), i.pending ? i.pending.data.map(q => (q.h ? [q.v, q.h, 1] : [q.v, hj(q.val)])) : 0]; };
      for (const uid of Object.keys(ledger0.mine).sort()) {
        if (uid === PIN_UID) continue;
        const M = ledger0.mine[uid];
        if (M.gone) goneP.push({ uid, exists: M.gone.exists, cover: M.gone.cover || {} });
        for (const wid of Object.keys(M.wgone || {}).sort()) goneW.push({ page: uid, wid, exists: M.wgone[wid].exists, cover: M.wgone[wid].cover || {} });
        const P = local.pages.get(uid);
        if (M.gone || !P || !M.p.exists || !M.p.exists.v) continue;
        // (a page held for its Undo isn't stamped, see stamp: a part changed here before it was deleted isn't the value
        // of its version, so the file has no version of that part)
        const kept = (E, lp) => !P.held || E.h === lp.h || (!!E.lh && E.lh === lp.h);
        const v = {}, has = k => M.p[k] && M.p[k].v && !(P.parts[k] && P.parts[k].skipped) && kept(M.p[k], P.parts[k]);
        v.exists = M.p.exists.v;
        for (const k of PAGE_PARTS) if (has(k)) v[k] = M.p[k].v;
        const size = P.parts.size.val, board = { name: P.parts.name.val, background: P.parts.look.val, scale: size.scale, shape: size.shape, uid, pos: P.parts.pos.val };
        let media;
        const key = P.parts.photo.val, ref = key ? (m.refs && m.refs[key]) || (M.p.photo && M.p.photo.h === key && M.p.photo.ref) : null;
        if (v.photo && key && !ref) delete v.photo;   // (a photo not in Photos yet: no version of it in the file)
        if (v.photo && key) media = { background: clone(ref) };
        if (v.photoLook && P.parts.photoLook.val) media = Object.assign(media || {}, { look: clone(P.parts.photoLook.val) });
        const instances = [];
        for (const wid of Array.from(P.wins.keys()).sort()) {
          const W = P.wins.get(wid), mw = M.w[wid];
          if (!mw || !mw.p.exists || !mw.p.exists.v) continue;
          const i = instOf(P, W, mw, kept);
          if (i) instances.push(i);
        }
        const C = H.canvasFor(size.scale);
        let vw = C.w, vh = C.h;
        if (size.shape === 'free') for (const i of instances) { vw = Math.max(vw, Math.ceil(i.rect.x + i.rect.w)); vh = Math.max(vh, Math.ceil(i.rect.y + i.rect.h)); }
        board.v = v;
        pages.push(Object.assign({ viewport: { width: vw, height: vh }, board }, media ? { media } : {}, { instances }));
        // (what the parts fingerprint covers: each part's fingerprint and version, not its value again)
        const page = [uid, PAGE_PARTS.map(k => (v[k] ? P.parts[k].h : 0)), v, media ? [media.background || null, media.look ? P.parts.photoLook.h : 0] : 0];
        canon.push(page.concat([instances.map(i => canonOf(P, i))]));
        if (m.whole) alone.push(page.concat([instances.map(i => boardOf(P, i))]));
      }
      // The pins' block (its tombstones in it, never in sync.gone).
      let pinned = null;
      if (withPins) {
        const instances = [], gone = [];
        for (const wid of Array.from(PP.wins.keys()).sort()) {
          const W = PP.wins.get(wid), mw = PM.w[wid];
          const i = mw && mw.p.exists && mw.p.exists.v && !(chrome && isImage(wid)) ? instOf(PP, W, mw, () => true) : null;
          if (i) instances.push(i);
        }
        for (const wid of Object.keys(PM.wgone || {}).sort()) if (!(chrome && isImage(wid))) gone.push({ wid, exists: PM.wgone[wid].exists, cover: PM.wgone[wid].cover || {} });
        pinned = { v: { exists: PM.p.exists.v }, instances, gone };
        canon.push([PIN_UID, pinned.v, instances.map(i => canonOf(PP, i)), gone]);
        if (m.whole) alone.push([PIN_UID, pinned.v, instances.map(i => boardOf(PP, i)), gone]);
      }
      pages.sort((a, c) => a.board.pos - c.board.pos || (a.board.uid < c.board.uid ? -1 : 1));
      const main = pages[0] || { viewport: { width: 2400, height: 1350 }, board: null, instances: [] };
      // the theme, accent and text style, as any export has them, and their versions (sync.style) while the values are
      // the ones stamped
      const ls = local.style || {}, val = k => (ls[k] ? ls[k].val : m[k] || null), style = {};
      for (const k of STYLE_PARTS) { const E = ((ledger0.sync || {}).style || {})[k]; if (E && E.v && ls[k] && E.h === ls[k].h) style[k] = E.v; }
      // (formatVersion 2: it names pictures in Photos, which an older 21Board's Import can't open)
      const obj = { format: '21board', formatVersion: named.length ? 2 : 1, kind: 'full', exportedAt: new Date(fin(m.at, 0)).toISOString(), generator: m.generator || '21Board',
        viewport: main.viewport };
      for (const k of STYLE_PARTS) { const v = val(k); if (!QUIET_STYLE.includes(k) || style[k] || (v !== null && v !== STYLE_DEF[k])) obj[k] = v; }
      obj.board = main.board;
      if (main.media) obj.media = main.media;
      obj.instances = main.instances;
      if (pages.length > 1) obj.pages = pages.map((p, i) => (i === 0 ? { main: true } : p));
      if (pinned) obj.pinned = pinned;
      // (sync.v 4 with one of the teacher's own images: in a window or a pin, in Mine, or deleted from Mine. A release from
      // before them drops a pick it doesn't know as soon as its window changes there, so it must not merge such a file.
      // Else 3 with pins, else 2: byte for byte the file 2026.11.29-4 writes for the same board)
      const picks = i => [i.data, i.config].concat(i.pending ? i.pending.data.map(q => q.val) : []).some(v => isObj(v) && isObj(v.b21pics));
      const v4 = pages.some(pg => pg.instances.some(picks)) || (!!pinned && (pinned.instances.some(i => i.widgetId === IMAGES || picks(i)) || pinned.gone.some(t => isImage(t.wid))));
      const v3 = !!pinned || pages.some(pg => pg.instances.some(i => i.v.pin || i.v.name));
      // (5 with a move in any version, or in what a deletion covers: to 2026.12.25-2 a move is a device's change, and a clash)
      const moved = x => !!x && typeof x === 'object' && (MOVE in x || Object.values(x).some(moved));
      // (6 with an image named that isn't in the file, only ever in Chrome: 2026.12.30-1, which reads up to 5, would write the
      // content without the image over its own, which has it, and take the two for a clash)
      obj.sync = { v: lacking ? 6 : moved([canon, goneP, goneW]) ? 5 : v4 ? 4 : v3 ? 3 : 2, dev: m.dev, folder: m.folder || null, name: m.name || '', seq: m.seq || 0, write: m.write || '', at: fin(m.at, 0), merged: m.merged || {},
        gone: { pages: goneP, windows: goneW }, style, left: m.left || null, sum: '' };
      // Bookkeeping (seq, write, at, merged) and z never make a write: only the parts do.
      const all = [goneP, goneW, canon, STYLE_PARTS.filter(k => k in obj).map(k => obj[k]).concat([style])];
      const partsH = hash53(JSON.stringify([m.name || '', m.folder || null, m.left || null].concat(all)));
      return Object.assign({ obj, partsH, pics: Array.from(new Set(named)) }, m.whole ? { boardH: hash53(JSON.stringify([goneP, goneW, alone, all[3]])) } : {});
    }
    // The text a file's checksum is taken over: the file with its sum left empty (as its writer had it).
    function sumText(obj) {
      const o = Object.assign({}, obj);
      o.sync = Object.assign({}, obj.sync, { sum: '' });
      return JSON.stringify(o);
    }
    // A device file (parsed, checksum checked) → a peer, leaving out units that aren't well formed (a missing unit is
    // never a deletion), or null if it isn't one. newer: made by a newer 21Board (not merged). sync.v 2 (from
    // 2026.11.18-15): a window's content may name its pictures in Photos, with its fingerprint in vh.data; sync.v 1 has
    // its pictures inside. o.whole: a live device's file (encode's m.whole). In Chrome, it's read as one from Chrome is,
    // Mine and all, and its images are beside it: peer.images, { "<24 hex>": data URL, or { b21photo } where it's named }.
    function decode(obj, o = {}) {
      const H = helpers(o), whole = H.bare && !!o.whole;
      if (!obj || typeof obj !== 'object' || obj.format !== '21board' || !obj.sync || typeof obj.sync !== 'object') return null;
      const s = obj.sync;
      // (1 to SYNC_V: one above is a newer 21Board's, merged by none of this release)
      if (!(Number.isInteger(s.v) && s.v >= 1 && s.v <= SYNC_V)) return typeof s.v === 'number' && s.v > SYNC_V ? { peer: null, skipped: [], newer: true } : null;
      // (pictures named in Photos from 2 on; the pins, and a window's pin and a pin's name, only from 3: a file that says 2
      // is read exactly as 2026.11.29-4 reads it. 4, 5, and 6 are read as 3 is: see encode)
      const v2 = s.v >= 2, v3 = s.v >= 3, HASH_RE = /^[0-9a-z]{1,16}$/;
      if (!isId(DEV_RE, s.dev)) return null;
      const skipped = [];
      let newer = false;
      const peer = { dev: s.dev, folder: typeof s.folder === 'string' ? s.folder.slice(0, 40) : null, name: typeof s.name === 'string' ? s.name.slice(0, 60) : '',
        seq: fin(s.seq, 0), write: typeof s.write === 'string' ? s.write.slice(0, 40) : '', at: fin(s.at, 0), left: s.left && typeof s.left === 'object' ? { at: fin(s.left.at, 0), erased: !!s.left.erased } : null,
        merged: {}, pages: new Map(), gone: { pages: new Map(), wins: new Map() } };
      const learn = v => { if (whole && isObj(v) && isObj(v.b21pics)) for (const [id, x] of Object.entries(v.b21pics)) if (/^[0-9a-f]{24}$/.test(id) && (typeof x === 'string' || (!(id in peer.images) && (refsIn({ x }) || []).length))) peer.images[id] = x; };   // (one in the file, before one to ask for)
      if (whole) peer.images = {};
      // (a content that names a picture: the fingerprint beside it, of the kind this device keeps, or null)
      const beside = (val, h, bh) => { const x = !whole ? h : bh !== undefined ? bh : isObj(val) && 'b21pics' in val ? null : h; return isId(HASH_RE, x) ? x : null; };
      if (s.merged && typeof s.merged === 'object') for (const [k, v] of Object.entries(s.merged)) if (DEV_RE.test(k) && typeof v === 'number') peer.merged[k] = v;
      const V = (a, x) => { const ok = okV(a); if (ok === 2) newer = true; return ok === 1 ? ver(a, Object.assign({ src: s.dev, has: true }, x)) : null; };
      const vvOk = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 500 && Object.entries(v).every(([k, n]) => KEY_RE.test(k) && typeof n === 'number' && isFinite(n) && n >= 0);
      const cover = c => { const out = {}; if (c && typeof c === 'object') for (const [k, v] of Object.entries(c)) if (k !== '__proto__' && /^[\w.@~/-]{1,140}$/.test(k) && vvOk(v)) out[k] = v; return out; };
      // A window (or a pin) in the file → its versions, into wins.
      const winIn = (i, sc, pins, wins) => {
        const iv = i && i.v;
        if (!i || !isId(WIDGET_RE, i.widgetId) || !Number.isInteger(i.instance) || i.instance < 1 || !isId(WID_RE, i.wid) || !iv || typeof iv !== 'object' || wins.has(i.wid)) throw new Error('window');
        const ex = V(iv.exists, { h: '1', val: true });
        if (!ex) throw new Error('window');
        const pw = { wid: i.wid, ident: { widgetId: i.widgetId, n: i.instance, createdAt: fin(i.createdAt, null), z: fin(i.z, 1) }, exists: ex, parts: {}, pending: [] };
        const rv = { rect: normRect(i.rect), maximized: !!i.maximized }, label = normLabel(i.copyOf);
        // (from Chrome, without the images it carries: a file from 2026.12.30-1 names them, with the whole content's fingerprint)
        const lean = val => (val === undefined ? null : H.bare ? bare(val) : val);
        const vals = { rect: rv, open: !!i.open, label, data: lean(i.data), conf: lean(i.config), language: normLang(i.language),
          pin: pins ? null : normPin(i.pin), name: pins ? normName(i.name) : null };
        if (pins && v3 && iv.name && !vals.name) throw new Error('window');   // (a pin's name it can't read: the pin is left out)
        // (content naming its pictures: only from sync.v 2 on, and only with its fingerprint beside it)
        const refs = iv.data && v2 ? refsIn(vals.data) : [], dh = refs && refs.length && i.vh ? beside(i.data, i.vh.data, i.vh.bare) : null;
        if (!refs || (refs.length && !dh)) throw new Error('window');
        for (const k of WIN_PARTS) {
          if (!iv[k] || ((k === 'pin' || k === 'name') && (!v3 || (k === 'pin') === pins))) continue;
          const fh = k === 'rect' && i.vh && isId(HASH_RE, i.vh.rect) ? i.vh.rect : k === 'data' ? dh : null;
          const h = fh || partH(k, vals[k], sc, H), x = V(iv[k], Object.assign({ h, val: vals[k], scale: sc }, k === 'data' || k === 'conf' ? bareOf(vals[k], h, H) : {}));
          if (x) pw.parts[k] = x;
        }
        if (iv.data) learn(i.data);
        if (iv.conf) learn(i.config);
        const pend = i.pending && Array.isArray(i.pending.data) ? i.pending.data : [];
        for (const q of pend.slice(0, 50)) {
          const qv = lean(q && q.val), qr = v2 ? refsIn(qv) : [];
          const qh = qr && qr.length ? beside(q.val, q.h, q.bare) : qr ? hj(qv) : null;
          const x = q && qh && V(q.v, Object.assign({ h: qh, val: qv }, bareOf(qv, qh, H)));
          if (x) { pw.pending.push(x); learn(q.val); }
        }
        wins.set(i.wid, pw);
      };
      const pageOf = e => {
        const bd = e && e.board, v = bd && bd.v;
        if (bd && bd.uid === PIN_UID) return null;   // (no page has the pins' uid)
        if (!bd || typeof bd !== 'object' || !isId(H.UID_RE, bd.uid) || !v || typeof v !== 'object') throw new Error('page');
        const exists = V(v.exists, { h: '1', val: true });
        if (!exists) throw new Error('page');
        const pv = pageVals(bd, H), sc = pv.size.scale, pp = { uid: bd.uid, scale: sc, exists, parts: {}, wins: new Map() };
        for (const k of ['name', 'look', 'size', 'pos']) {
          if (!v[k] || (k === 'name' && typeof bd.name !== 'string') || (k === 'pos' && pv.pos === null)) continue;
          const x = V(v[k], { h: hj(pv[k]), val: pv[k] });
          if (x) pp.parts[k] = x;
        }
        const media = e.media && typeof e.media === 'object' ? e.media : {}, bg = media.background;
        if (v.photo) {
          let key = null, ref = null;
          if (bg && typeof bg === 'object') {
            if (!isId(H.PHOTO_FILE_RE, bg.file) || !(bg.w > 0) || !(bg.h > 0)) key = undefined;
            else { ref = { file: bg.file, w: +bg.w, h: +bg.h, bytes: fin(bg.bytes, 0), name: String(bg.name || MERGE_NAMES.photo).slice(0, 80), addedAt: fin(bg.addedAt, 0) }; key = H.photoKeyOf(ref); }
          }
          const x = key === undefined ? null : V(v.photo, { h: key || '-', val: key, ref });
          if (x) pp.parts.photo = x;
        }
        if (v.photoLook) { const look = media.look ? H.look(media.look) : null, x = V(v.photoLook, { h: hj(look), val: look }); if (x) pp.parts.photoLook = x; }
        for (const i of Array.isArray(e.instances) ? e.instances : []) {
          try { winIn(i, sc, false, pp.wins); } catch (err) { skipped.push(LEFT_OUT.win(i && i.wid)); }
        }
        return pp;
      };
      const list = [obj].concat(Array.isArray(obj.pages) ? obj.pages.filter(e => e && !e.main) : []);
      for (const e of list) {
        if (e === obj && !obj.board) continue;
        try { const pp = pageOf(e); if (pp && !peer.pages.has(pp.uid)) peer.pages.set(pp.uid, pp); } catch (err) { skipped.push(LEFT_OUT.page(e && e.board && e.board.uid)); }
      }
      // The pins (from sync.v 3 on): their page, at scale 1, and their tombstones.
      const pn = v3 && obj.pinned && typeof obj.pinned === 'object' ? obj.pinned : null;
      if (pn) {
        const ex = pn.v && typeof pn.v === 'object' ? V(pn.v.exists, { h: '1', val: true }) : null;
        if (ex) {
          const pp = { uid: PIN_UID, scale: 1, exists: ex, parts: {}, wins: new Map() };
          for (const i of Array.isArray(pn.instances) ? pn.instances : []) {
            if (H.bare && !whole && i && i.widgetId === IMAGES) continue;   // (Mine is each device's own there)
            if (i && H.noPin(i.widgetId)) { skipped.push(LEFT_OUT.pin(i.wid)); continue; }   // (a district app's: never a pin here)
            try { winIn(i, 1, true, pp.wins); } catch (err) { skipped.push(LEFT_OUT.pin(i && i.wid)); }
          }
          peer.pages.set(PIN_UID, pp);
        } else if (pn.v) skipped.push('pins');
        for (const t of Array.isArray(pn.gone) ? pn.gone : []) {
          if (H.bare && !whole && t && isImage(t.wid)) continue;
          const x = t && isId(WID_RE, t.wid) ? V(t.exists, { h: '0', val: false, cover: cover(t.cover) }) : null;
          if (x && !(peer.pages.get(PIN_UID) && peer.pages.get(PIN_UID).wins.has(t.wid))) peer.gone.wins.set(`${PIN_UID} ${t.wid}`, { page: PIN_UID, wid: t.wid, exists: x }); else skipped.push('unpinned');
        }
      }
      const g = s.gone && typeof s.gone === 'object' ? s.gone : {};
      for (const t of Array.isArray(g.pages) ? g.pages : []) {
        if (t && t.uid === PIN_UID) continue;   // (never a page)
        const x = t && isId(H.UID_RE, t.uid) && !peer.pages.has(t.uid) ? V(t.exists, { h: '0', val: false, cover: cover(t.cover) }) : null;
        if (x) peer.gone.pages.set(t.uid, x); else skipped.push(LEFT_OUT.deletedPage);
      }
      for (const t of Array.isArray(g.windows) ? g.windows : []) {
        if (t && t.page === PIN_UID) continue;   // (a pin's tombstone is in the pinned block only)
        const x = t && isId(H.UID_RE, t.page) && isId(WID_RE, t.wid) ? V(t.exists, { h: '0', val: false, cover: cover(t.cover) }) : null;
        if (x && !(peer.pages.get(t.page) && peer.pages.get(t.page).wins.has(t.wid))) peer.gone.wins.set(`${t.page} ${t.wid}`, { page: t.page, wid: t.wid, exists: x }); else skipped.push(LEFT_OUT.deletedWindow);
      }
      // the theme, accent and text style: a version in sync.style, with a value this release knows (a file from before
      // 2026.11.16-4 has none, and one from 2026.11.16-4 none of the text style: it says nothing about them)
      peer.style = {};
      const sv = s.style && typeof s.style === 'object' ? s.style : {};
      for (const k of STYLE_PARTS) {
        if (!sv[k]) continue;
        const val = obj[k], x = styleOk(k, val, H) ? V(sv[k], { h: hj(val), val }) : null;
        if (x) peer.style[k] = x; else skipped.push(k);
      }
      if (newer) return { peer: null, skipped, newer: true };
      return { peer, skipped, newer: false };
    }

    // ---- tidying: a tombstone goes once this device has held it LINK_GONE_MS and every device shows it (§3.5). It is
    // noted in sync.dropped for LINK_GONE_MS more, so that the files that still hold it don't bring it back (join).
    function gc(ledger0, peers, files, o = {}) {
      const L = own(ledger0), now = fin(o.now, 0), dev = o.dev, goneMs = fin(o.goneMs, DEF.goneMs), peerGone = fin(o.peerGoneMs, DEF.peerGoneMs);
      const dropped = {};
      for (const [k, x] of Object.entries(L.sync.dropped || {})) if (x && now - fin(x.at, 0) < goneMs) dropped[k] = x;
      const drop = (k, T) => { dropped[k] = { vv: T.exists[1], at: now }; };
      const have = files instanceof Set ? files : new Set(files ? Object.keys(files) : []);
      const byDev = new Map((peers || []).map(p => [p.dev, p]));
      const shows = (T, unitOf) => Object.entries(L.sync.peers || {}).every(([d, info]) => {
        if (d === dev) return true;
        const f = byDev.get(d);
        if (!have.has(d) || !f) return (info.left && info.left.erased && !have.has(d)) || now - fin(info.missingSince || now, now) >= peerGone;
        const u = unitOf(f);
        if (u === 'alive') return false;
        if (u) return leq(T.exists[1], u.vv);
        return fin(f.merged[dev], 0) >= fin(T.seq, Infinity);
      });
      for (const [uid, M] of Object.entries(L.mine)) {
        const ripe = T => T && T.seq != null && now - fin(T.seen, now) >= goneMs;
        let M2 = M;
        if (M.gone && !M.keep && ripe(M.gone) && shows(M.gone, f => (f.pages.has(uid) ? 'alive' : f.gone.pages.get(uid) || null))) { drop(uid, M.gone); delete L.mine[uid]; continue; }
        for (const [wid, T] of Object.entries(M.wgone || {})) {
          if (!ripe(T) || (M.keepW && M.keepW[wid])) continue;   // (kept for keepW, as the page's is for keep)
          if (!shows(T, f => { const p = f.pages.get(uid); if (p && p.wins.has(wid)) return 'alive'; const g = f.gone.wins.get(`${uid} ${wid}`); return g ? g.exists : null; })) continue;
          if (M2 === M) { M2 = cloneMine(M); L.mine[uid] = M2; }
          drop(`${uid} ${wid}`, T);
          delete M2.wgone[wid];
        }
      }
      if (Object.keys(dropped).length || L.sync.dropped) L.sync = Object.assign({}, L.sync, { dropped });
      return L;
    }
    // Does this ledger hold everything in that file (so the file can go)?
    function includes(ledger0, peer) {
      const inV = (v, E) => !!E && !!E.v && [E.v].concat((E.pending || []).map(q => q.v)).some(a => leq(v.vv, a[1]) || superseded(v, ver(a)));
      // (a version nobody chose (t 0) is nothing this device lacks while it keeps its own value instead, with no version:
      // plan never lets one replace it, see there)
      for (const k in peer.style || {}) {
        const v = peer.style[k], E = ((ledger0.sync || {}).style || {})[k];
        if (!fin(v.t, 0) && E && !E.v) continue;
        if (!inV(v, E)) return false;
      }
      const dropped = (ledger0.sync && ledger0.sync.dropped) || {}, collected = (k, vv) => !!dropped[k] && leq(vv, dropped[k].vv);   // (deletions collected here, see gc)
      for (const [uid, pp] of peer.pages) {
        const M = ledger0.mine[uid];
        if (!M) return false;
        if (M.gone) {
          // (every version of the page and its windows, pending ones too, within what the deletion covered, or within a
          // window's own deletion: otherwise merging the file would bring the page back, see shown)
          const C = M.gone.cover || {};
          if (!leq(pp.exists.vv, M.gone.exists[1])) return false;
          for (const k in pp.parts) if (!leq(pp.parts[k].vv, C[k] || {})) return false;
          for (const [wid, pw] of pp.wins) {
            const T = (M.wgone || {})[wid], under = (vv, k) => leq(vv, C[`${wid}/${k}`] || {}) || (!!T && leq(vv, (k === 'exists' ? T.exists[1] : (T.cover || {})[k]) || {}));
            if (!under(pw.exists.vv, 'exists')) return false;
            for (const k in pw.parts) if (k !== 'language' && k !== 'pin' && !under(pw.parts[k].vv, k)) return false;   // (a window's language or pin never brings it back: Rule 2)
            for (const q of pw.pending) if (!under(q.vv, 'data')) return false;
          }
          continue;
        }
        if (!inV(pp.exists, M.p.exists)) return false;
        for (const k in pp.parts) if (!inV(pp.parts[k], M.p[k])) return false;
        for (const [wid, pw] of pp.wins) {
          const mw = M.w[wid], T = M.wgone && M.wgone[wid];
          if (T) {
            if (!leq(pw.exists.vv, T.exists[1])) return false;
            for (const k in pw.parts) if (k !== 'language' && k !== 'pin' && !leq(pw.parts[k].vv, (T.cover || {})[k] || {})) return false;
            for (const q of pw.pending) if (!leq(q.vv, (T.cover || {}).data || {})) return false;
            continue;
          }
          if (!mw || !inV(pw.exists, mw.p.exists)) return false;
          for (const k in pw.parts) if (!inV(pw.parts[k], mw.p[k])) return false;
          for (const q of pw.pending) if (!inV(q, mw.p.data)) return false;
        }
      }
      for (const [uid, T] of peer.gone.pages) { const M = ledger0.mine[uid]; if (M && !M.gone && !(M.p.exists && leq(T.vv, M.p.exists.v[1]))) return false; if (M && M.gone && !leq(T.vv, M.gone.exists[1])) return false; }
      for (const T of peer.gone.wins.values()) {
        if (collected(`${T.page} ${T.wid}`, T.exists.vv) || dropped[T.page]) continue;
        const M = ledger0.mine[T.page];
        if (!M) return false;
        if (M.gone) continue;
        const mw = M.w[T.wid], G = M.wgone && M.wgone[T.wid];
        if (G ? !leq(T.exists.vv, G.exists[1]) : !(mw && mw.p.exists && leq(T.exists.vv, mw.p.exists.v[1]))) return false;
      }
      return true;
    }
    // A lost ledger, rebuilt from this device's own file (its versions; fingerprints from its values).
    function rebuild(peer, o = {}) {
      const L = ledger({ dev: peer.dev, folder: peer.folder, seq: peer.seq, write: peer.write, peers: {}, ctr: 0, maxSeen: 0 }, []);
      let ctr = 0;
      const E = v => { ctr = Math.max(ctr, v.vv[peer.dev] || 0); return { h: v.h, v: arr(v), rev: 0 }; };
      for (const [uid, pp] of peer.pages) {
        const M = newMine(uid, 0);
        M.p.exists = E(pp.exists);
        for (const k in pp.parts) M.p[k] = Object.assign(E(pp.parts[k]), k === 'photo' && pp.parts[k].ref ? { ref: pp.parts[k].ref } : {});
        for (const [wid, pw] of pp.wins) {
          const mw = { ikey: `${pw.ident.widgetId}:${pw.ident.n}`, p: { exists: E(pw.exists) } };
          for (const k in pw.parts) mw.p[k] = E(pw.parts[k]);
          if (pw.pending.length && mw.p.data) mw.p.data.pending = pw.pending.map(q => ({ v: arr(q), val: q.val, h: q.h }));
          M.w[wid] = mw;
        }
        L.mine[uid] = M;
      }
      for (const [uid, T] of peer.gone.pages) { const M = newMine(uid, 0); M.gone = { exists: arr(T), cover: T.cover || {}, seq: peer.seq, seen: fin(o.now, 0) }; L.mine[uid] = M; ctr = Math.max(ctr, T.vv[peer.dev] || 0); }
      for (const T of peer.gone.wins.values()) { const M = L.mine[T.page] || (L.mine[T.page] = newMine(T.page, 0)); M.wgone[T.wid] = { exists: arr(T.exists), cover: T.exists.cover || {}, seq: peer.seq, seen: fin(o.now, 0) }; }
      for (const k in peer.style || {}) { const v = peer.style[k]; L.sync.style = Object.assign({}, L.sync.style, { [k]: { h: v.h, v: arr(v) } }); ctr = Math.max(ctr, v.vv[peer.dev] || 0); }
      L.sync.ctr = ctr;
      L.sync.merged = Object.assign({}, peer.merged);
      L.base = {};
      return L;
    }

    return { read, stamp, decode, sumText, join, shown, plan, encode, gc, includes, rebuild, photosWanted, picsWanted, imagesWanted, imagesLacked, rekey, bare, prints, ledger, records, patchSettings, joinPatches, newWid, copyWid, timerWid, ringer, ringsHere,
      MOVED, isMoved, movedWid, movedData, movedConf, changedAt, movedOnto,
      partH, okV, leq, vjoin, picType, sniff, refsIn, fill, slim, PAGE_PARTS, WIN_PARTS, STYLE_PARTS, WID_RE, DEV_RE, isId, PIC_MIN, PIC_FILE_RE, PIC_EXT, LANGS, normLang,
      PIN_UID, PIN_B, PIN_N, SYNC_V, IMAGES, isImage, normPin, normName, mineKey, keyOf };
  })();
  // #endregion Board Sync merge
  return Merge;
};
