# 21Board data format

21Board stores everything **on the device**, in the browser's IndexedDB. With Board Sync, the board is also in
the teacher's Google Drive folder. With Board in Chrome, it's also in their Chrome Sync. 21Board has no servers to store
data.

- [IndexedDB layout](#indexeddb-layout)
- [Record types](#record-types)
- [Board history](#board-history)
- [Instances: numbering, closing, reopening](#instances-numbering-closing-reopening)
- [Keeping several open copies in sync](#keeping-several-open-copies-in-sync)
- [The .21board file](#the-21board-file)
- [21Board apps](#21board-apps)

---

## IndexedDB layout

| | |
| --- | --- |
| Database | `21Board` (version 1) |
| Object store | `records`, `keyPath: "key"` |

The dev window's test board uses the same layout in its own database, `21Board-dev`, or in memory where
storage is blocked, with its own sync channel, `21board-dev-sync`. It never touches `21Board`.

Every record is a JSON envelope:

```js
{
  key: "data:1:timer:2",     // see keys below
  type: "data",              // "settings" | "board" | "inst" | "data" | "conf"
  rev: 14,                   // increases by 1 on every write (used for sync)
  updatedAt: 1762713600000,  // ms since epoch
  by: "k3j9x0aa",            // id of the tab that wrote it
  value: { ... }             // the actual JSON
}
```

Keys (`<b>` = board id, one per page; `<n>` = instance number):

| Key | `type` | `value` |
| --- | --- | --- |
| `settings` | `settings` | Board-wide preferences (below) |
| `board:<b>` | `board` | Board name and background |
| `inst:<b>:<widgetId>:<n>` | `inst` | One window/instance: geometry, open/closed, stacking |
| `data:<b>:<widgetId>:<n>` | `data` | That instance's **content**: whatever the widget passed to `Board21.save()` |
| `conf:<b>:<widgetId>:<n>` | `conf` | That instance's **config**: whatever it passed to `Board21.saveConfig()` |
| `media:<b>:background` | `media` | The board's **background photo** on this device (see below). Kept apart from `board:<b>` |
| `media:<b>:background-look` | `media` | How that photo is shown on this device |
| `devfile:<widgetId>` | `devfile` | A test widget uploaded as a file in Developer mode (below). This device only |
| `pin:<widgetId>:<n>` | `pin` | One pin: its name, size, and language, on no page (below) |
| `pdata:<widgetId>:<n>` | `pdata` | That pin's **content**, shown by every window of it |
| `pconf:<widgetId>:<n>` | `pconf` | That pin's **config** |
| `unpinned:<wid>:<at>` | `unpinned` | A pin in *Recently unpinned*, with its content. This device only, 30 days |

Widget ids are limited to `a-z 0-9 -`, so keys can be split on `:`.

The board id is in every key. Each **page** is a board of its own (`board:<b>`, `inst:<b>:…`, and so on).
`settings.activeBoard` is the page every tab on the device shows, and `settings.boards` is the pages' order.
Page ids are never reused. `settings.lastBoard` is the highest one used, and a new page also skips any id that
still has records or Board history. A deleted page waits in `settings.deletedBoards`, records and all, while its
Undo is offered; `settings.deletedAt` says when it was deleted. Then its records and its Board history are
deleted. If 21Board closed before the Undo ended, the page is cleared the next time 21Board opens, once a little
over 20 seconds have passed since it was deleted. A tab opened meanwhile never clears a page whose Undo another tab
still offers. A record of a page missing from `settings.boards`, and not deleted, shows as a page at the end,
never hidden. Two pages never share a `board.uid` (see Import below). *Erase everything* keeps the id of the page
shown, so its Board history ("Before erasing everything") stays that page's. The other pages' Board history goes.

While 21Board is open, each tab also holds the other pages' records in memory. If the browser throws the
database away under an open board, every page is written back, not just the one shown. A backup made when
storage can't be read still has every page.

Outside the database, `localStorage["21board-last-release"]` notes the last release this device ran, such as
`{"version":"2026.11.12-1","build":"3fa9c1d2"}`. When another one opens, the board says "Updated to …" once. This
device only. Never synced or exported, and not in Board history.

`localStorage["21board-dark"]` is `"1"` while the board shows dark, and empty otherwise. The starting screen reads it
before the settings load, so a dark board starts dark. This device only. Never synced or exported, and not in Board
history.

`sessionStorage["21board-shade"]` is `"down"` while the screen shade covers the board in this browser tab, and gone once
it's up. A reload keeps it, so the board stays covered. A lock removes it, and so does any other start. This browser tab
only. Never synced or exported, and not in Board history.

`sessionStorage["21board-rang"]` has the last 20 ends this browser tab rang for Timers on other pages, so a reload doesn't
ring one twice. This browser tab only. Never synced or exported, and not in Board history.

The Symbol Picker keeps its Recent tab in `localStorage` too, shared by every widget, window, and 21Board app on this
device. `21board-emoji-recent` holds the last 56 picks, newest first, such as `["🌈","img:078e7b016699294cb70daee5"]`. It
drops an image that's no longer in Mine. This device only. Never in a board, Board Sync, a file, or Board history. *Erase
everything* clears it. `21board-emoji-tone`, the skin tone earlier releases kept, is removed. A widget saves the pick
itself in its own content, never its name. See [WIDGET-SDK.md, "Emoji"](WIDGET-SDK.md#emoji).

---

## Record types

### `settings`

```js
{
  theme: "system",         // "light" | "dark" | "system" (Auto, the default for a new device; a device keeps what it has,
                           //   and one from before 2026.11.16-1 with no settings record yet keeps "light": its settings
                           //   are saved when 21Board starts and finds none)
  snapping: true,          // snap windows together and resist overlap
  resistance: "normal",    // "gentle" | "normal" | "strong" — how hard you push to overlap
                           //   (Settings → Advanced → Windows stop at each other's edges: Off = snapping false;
                           //   Light / Medium / Firm = snapping true with "gentle" / "normal" / "strong")
  pickerCorners: "both",   // Settings → Advanced → Widget Picker: "both" | "left" | "right"
  accent: "blue",          // the accent every release reads: "blue" | "purple" | "red" (shown as Rose) | "orange" | "green" | "slate".
                           //   "blue" for a custom color. "pink" and "teal", from before 2026.11.18-2, show as Blue.
  accentColor: "#8040c0",  // from 2026.11.18-2: the accent chosen, one of the six or a custom "#rrggbb" (lowercase);
                           //   "" before any. It shows while accent goes with it: itself, or "blue" for a custom color.
                           //   Otherwise a release before 2026.11.18-2 chose accent since, and accent shows.
  themeAt: 1794460416170,  // when the theme, the accent, and the default widget language were last chosen on this
  accentAt: 1794460410000, //   device (ms; set by a change made here, never by Board Sync): of two choices made apart,
  lettersAt: 1794460420000,//   the later wins on every device (accentColorAt from 2026.11.18-2, widgetLanguageAt from
  accentColorAt: 1794460410000,     // 2026.11.28-1). lettersAt: the text style's, kept for releases up to 2026.11.28-1
  widgetLanguageAt: 1794460430000,
  motionAt: 1794460440000, //   (Reduce motion's, from 2026.12.11-8)
  locked: false,           // Lock in the Widget Picker: false | "all" (Lock everything) | "widgets" (Widgets still work)
  awake: "off",            // Settings → Classroom → Stay awake: "off" | "on" (the screen is kept on while 21Board is showing)
  clock: "auto",           // Settings → Advanced → Clock in the corner: "on" | "off" | "auto" (the default: only in full screen)
  shade: "on",             // Settings → Appearance → Screen shade: "on" (the default) | "off"
  shadeColor: "board",     // Settings → Appearance → Color, under Screen shade: "board" (the page's background, the
                           //   default) | "black"
  shadeRelease: "gentle",  // Settings → Advanced → Screen shade, which way it goes when let go: "gentle" (the
                           //   default) | "firm" | "back"
  welcome: "open",         // the welcome on a brand-new board: "open" | "synced" | "seeded" (a board came from Chrome) | "done"; missing on a device from before 2026.11.29-4
  letters: "standard",     // the text style, shown and chosen only by releases up to 2026.11.28-1: "standard" | "legible" | "early". Later releases never choose one. They keep it, and take a later one from an older device through Board Sync.
  widgetLanguage: "en",    // Settings → Classroom → Default widget language: "en" | "es" | "ru" | "uk", the language new windows start in
  motion: "auto",          // Settings → Advanced → Reduce motion: "auto" (off, the default: the device decides) | "less" (on)
  lastBackupAt: null,      // ms of the last full backup (an export of every page, or Board Sync writing this device's
                           //   file), for backup reminders and the amber dot on Settings → Advanced (only when overdue)
  devMode: false,          // Settings → Advanced → Developer mode
  activeBoard: 1,          // the page shown, in every tab (start-up falls back to the first page if it is gone)
  boards: [1, 3, 2],       // the pages in order (board ids)
  deletedBoards: [],       // pages deleted while their Undo is offered
  deletedAt: {},           // when each of those was deleted (ms), e.g. { "2": 1794460416170 }
  deletedImages: [],       // from 2026.12.25-3: the last 200 of the teacher's own images deleted from Mine, such as
                           //   "img:078e7b016699294cb70daee5". An old First/Then photo never brings one back. Missing
                           //   until there is one
  lastBoard: 3             // the highest page id used so far (never used again)
}
```

Only `theme`, the accent, and `widgetLanguage`, the default widget language, go into exported files. Files from
2026.11.17-2 to 2026.11.28-1 also hold `letters`, the text style. Later releases ignore it. Device files still carry it
(Board Sync, below). `widgetLanguage` is new in 2026.11.28-1. It syncs board-wide like `theme`. An export's `accent` is the accent shown: one
of the six, or a custom color. A device file has `accent` and `accentColor` as they are stored. With Board Sync they are
the board's, on every device linked to the folder, and the later choice wins, as for a page's name (see
`link:sync.style` below). *Import › Replace this page* takes the file's values as a choice made here, so they sync. A
file without `widgetLanguage` leaves the default widget language as it is. Its
Undo puts back the values it replaced, again as a choice made here, so that syncs too. *Open an old board* on a new
board's welcome takes them the same way, with no Undo. A default widget language chosen while the welcome showed is
then chosen again. The other ways to import, and going back in Board history, never change them. `locked`, `awake`,
`clock`, `shade`, `shadeColor`, `shadeRelease`, `welcome`, and `deletedImages` belong to this device. They are never in exports, Board
history, or the Google Drive folder, and an import leaves them as they are.

`shade`, `shadeColor`, and `shadeRelease` are new in 2026.12.13-1. Any other value reads as the default. An older
release ignores them.

`motion`, Reduce motion, is new in 2026.12.11-8. With Board Sync it's on every device, like `theme`. It's never in an
export or Board history, and an import leaves it as it is. While the device asks for less motion, Reduce motion is on
whatever `motion` says, and `motion` stays as saved. An older release ignores it.

Before 2026.11.18-18, `locked` was a switch in Settings, `true` or `false`, that kept windows in place. A device
locked then now reads as `"widgets"`, which does the same. So does any other truthy value but `"all"`. An older
21Board reads any truthy value as its switch on.

Older versions had a third choice for `awake`, `"hours"` (school hours, Monday to Friday, from `awakeFrom` to
`awakeTo`, `"HH:MM"`). 21Board reads `"hours"` as `"on"`, since the teacher wanted the screen on in class. It drops
`awakeFrom` and `awakeTo` when it reads the record, so the next save of the settings leaves them out.

Before 2026.11.18-1, `clock` was in Settings → Appearance: `"off"`, `"time"`, or `"date"`, the default. 21Board
reads `"date"` as `"auto"`, because most devices saved it without anyone choosing it. It reads `"time"` as `"on"`,
and any value it doesn't know as `"auto"`. The record keeps its old value until someone changes Clock in the corner.
An older release reads `"on"` and `"auto"` as its own default, Time and date.

Older versions also kept `devWidgets` here: test widgets added in Developer mode by their path on the site
(`[{ id, name, entry }]`). That way of testing a widget is gone. 21Board ignores `devWidgets`, whatever it
holds, and drops it when it reads the record, so the next save of the settings leaves it out. Windows of those
widgets are kept like any window whose widget isn't installed: hidden, and listed in Settings as *Widget not
installed*. Test widgets are now uploaded as a file. See [`devfile:<widgetId>`](#devfilewidgetid-this-device-only).

### `board:<b>`

```js
{
  id: 1, name: "Page 1",         // id: the board's slot on this device
  uid: "7c1e…",                  // a unique id, made once: the same page on every device (Board Sync)
  background: { color: "#1f3a2c" | null, pattern: "none" | "dots" | "grid" | "lines" | "handwriting" | "graph" },
  scale: 0.8,                    // size of windows and menus (0.5–2), as on a 1920 × 1080 screen; see "Layout space"
  shape: "16:9",                 // "16:9" (Widescreen, the default) | "free" (Fill: fills any window)
  layout: { w: 2400, h: 1350 },  // the 16:9 board in layout px: 1920/scale × 1080/scale (kept for older readers)
  pos: 2                         // the page's place among the pages: they are in (pos, uid) order
}
```

A new device's first page is "Page 1". On devices set up before 2026.11.18-12 it's "My Board". Saved pages keep
their names. Board Sync never sends an untouched first page by either name. That empty page would otherwise be added
to every board that joins. While `settings.welcome` is "open", "synced", or "seeded", it counts as untouched at any size,
shape, or background (color or pattern).

`uid` is which page this is, on every device and in Board history. Board Sync merges pages by it. Two pages on one
device never share one. `pos` orders the pages. A new or moved page gets a `pos` between its neighbors'. When the
gap gets below 1e-6, every page is numbered 1, 2, 3… again. `settings.boards` is this device's copy of that order,
rebuilt from `pos` when they disagree, never the other way round. A page from before `pos` existed gets its place
in `settings.boards` plus 1 the first time Board Sync looks at the board.

`color: null` follows the light or dark theme. Settings offers White `#ffffff`, Paper `#f3ede1`, Sky `#e0f2fe`,
Mint `#dcfce7`, Blush `#fce7f3`, Lavender `#ede9fe`, Slate `#334155`, Chalkboard `#1f3a2c`, Navy `#1e293b`, Black
`#0a0a0a`, or any color (Custom…). Older versions had a lighter Paper `#faf7f0` and a Sand `#fef3c7`: a board or file
with either reads as the new Paper `#f3ede1`, which 21Board writes back the next time it saves the board.

`pattern` is kept but not shown. Settings no longer offers patterns, and the board draws none. It is still read,
checked, saved, exported, and imported as before, so each board keeps its choice for an older 21Board, which shows
patterns, and for a later one that brings them back. `"handwriting"` (rows for young writers: solid top and base lines, a dashed
midline) and `"graph"` (graph paper: fine squares, a stronger line every 5) were added later; an older 21Board shows
no pattern for them, and an import there turns them into `"none"`. Any other value reads as `"none"`.

### `devfile:<widgetId>` (this device only)

A test widget uploaded under Settings → Advanced → Developer mode → *Test a widget* → *Upload file…* (see
[docs/WIDGET-SDK.md, "Inside 21Board"](WIDGET-SDK.md#inside-21board)). `widgetId` is `dev-` plus the id in the
file's manifest block, or its name. Never exported, and never written by an import, so a `.21board` file
can't bring code that runs. *Erase everything* deletes it. While one starts, `localStorage["21board-devfile-starts"]`
notes it for a few seconds (`{"<tab>:<widgetId>": time}`), so a widget that froze the board isn't started again
by itself.

```js
{
  id: "dev-my-widget",
  name: "My Widget (test)",      // from the manifest block (or the page's title, or the file name)
  file: "index.html",            // the file's name, as picked
  size: 18234,                   // bytes
  src: "<!DOCTYPE html>…",       // the file's text (at most 5 MB)
  version: "1.0.0",              // from the manifest block
  window: { width: 320, height: 240, … },   // from the manifest block, or null
  at: 1762713600000              // when it was uploaded
}
```

### `link:folder`, `link:state`, `link:sync`, `link:mine-<uid>`, `link:pinned`, and `link:live` (this device only)

Board Sync's link to a shared Google Drive folder, and its bookkeeping (see README, "Board Sync"). Never exported,
never in Board history. `link:folder` holds the folder handle Chrome gives 21Board (stored as is, not as JSON).
`link:state`:

```js
{
  device: { id: "…", label: "the laptop" },   // label: "This device's name", shown on the other devices and in this device's file name.
                                              //   21Board's first guess is "the smartboard" on a 16:9 screen 3,000 device pixels
                                              //   wide or more, otherwise "the laptop". A name given before 2026.11.29-4 stays.
  tidy: { at, seen: { "Photos/<photo file>": <when first found unused> },     // the last tidying of Photos (see below)
          copies: { "Board history/<copy>": { size, lastModified, files } } },   // the pictures each history copy names
  shown: { "<page uid>": <when last shown here> },  // for the note on a page changed while it wasn't shown
  sound: { pick: "<device key>" | "both", at }      // labs: Settings › Live sync › Sound, and when. Two live devices tell each other,
                                                    //   and keep the later pick. A key that's neither of the two counts as none.
}
```

`link:sync` (the ledger's head) and `link:mine-<page uid>` (one per page, deleted pages too) are written only by
the tab that holds the Web Lock `21board-link`, in the transaction of a round, never through the Writer. They hold
fingerprints and versions of the board's parts, never the board's values:

```js
// link:sync
{ v: 1, dev: "k3j9a1b2c3d4",                       // this device's key: its id without dashes, 12 characters
  folder: "f7q2m9x0c1d4", folderName: "21Board",   // the folder's id (made by the first device, taken by the others: the smaller wins), and its name ("": the board in Chrome, whose id is b21.b's)
  dir: <FileSystemDirectoryHandle>,                // where the browser can store one (linking the same folder again carries on)
  mode: null, first: false, linkAt,                // a folder just linked: 'wait' until the first look decides 'seed' | 'join' | 'take' | 'carry'; first: that round deletes nothing anywhere
  bare: true,                                      // the board in Chrome only: the fingerprints of contents and settings here are without the images they carry (below)
  chanWant: null | "take" | "join" | "blank",      // what the teacher tapped on Board in Chrome's offer, or "blank", a new device's take, until the round that decides. Only on a device that has used Board in Chrome
  other, switched, goneThere, keptThere,           // a take from another folder, for set-up's last step: that folder's name, and the pages shown here that it has as deleted (and how many others)
  dropHere: null | ["<page uid>"],                 // after a take's round: this device's own page that was shown then, removed here (only) once another page is shown
  ctr, maxSeen,                                    // the last counter given out; the highest merged from other devices (at most a day ahead of this clock)
  seq, writes: ["q7c2m0x1", …], wseqs: [ … ],      // the last write's sequence number (never goes back), the last 20 write ids and their seqs, noted before each write
  file, sum, partsH, wroteAt, refs: { "<page uid>": { file, w, h, bytes, name, addedAt, key } },   // the last file written, its checksum, a fingerprint of its parts, when, and the photos it names
  pics: ["<file in Photos>", …],                   // the windows' pictures it names: the next write doesn't look at them again
  localAt,                                         // when a change made here was last found (for "Not synced" in a folder that can only be viewed)
  peers: { "<dev>": { seq, seen, changedAt, name, file, at, left, missingSince, folder } },   // every device seen in the folder; changedAt and missingSince are this device's clock
  last: { dev, name, at }, gcAt, left: null,       // the last merge that changed something here; Unlink or Erase's last write
  dropped: { "<page uid>" | "<page uid> <wid>": { vv, at } },   // deletions collected here (gc) in the last 30 days
  style: { theme: { h, v: [by, {dev: n}, t] }, accent: { h, v }, letters: { h, v }, accentColor: { h, v }, widgetLanguage: { h, v }, motion: { h, v } },   // the board's theme, accent, text style, default widget language, and Reduce motion: their parts (below)
  want: null | "live-keep" | "live-first", take: null | true }   // Live sync's first meeting (below): keep this board, or wait for the other device's; take: this device had a board, or picked the other on Two boards

// link:mine-<page uid>: the page's parts and its windows' parts, each { h: fingerprint, v: [by, {dev: n}, t], rev }
{ uid, b, p: { exists, name, look, size, pos, photo, photoLook }, w: { "<wid>": { ikey, p: { exists, rect, open, data, conf, label, language } } },
  hist: { at, local }, quiet: { from: ["<dev>"], at, t } | null, gone: null | { exists, cover, seq, seen }, wgone: { "<wid>": { exists, cover, seq, seen } } }
// (quiet.at: when a merge changed the page here, for "shown since"; t: when the newest of those changes was made, which the note says)
```

A part's entry may also hold:

- `pending`: content versions kept beside the main one, with their values, until a copy is made. One this device
  showed has `here: 1`, which never goes in a file. A deletion made here covers it. `pics` holds the images
  the content names but doesn't carry, if this device has them. It never goes in a file either.
- `applied`, `prevH`, `prevV`, and `val`: what a merge wrote to it, the fingerprint and version it had before, and
  the value written. They are kept until a change based on that write is written, and kept by a later merge that
  writes another part of the same record (see "Keeping several open copies in sync").
- `prevHs`: when merges wrote the part again before any change here was based on them, the fingerprints it had in
  between, all of them old values. `prevH`/`prevV` stay the first. For a value with images it also has both
  fingerprints, the one in Chrome and the one in a folder.
- `prevSc`: for a place a merge converted to a new page scale, the scale it was at, so the old place written back
  by a tab that hadn't seen it is known by its fingerprint there.
- `lh`: a place written at this page's scale from another's, or rescaled here. Not a move.
- `s1`: a place's version at scale 1, unrounded. A place rescaled here that rounds to another whole pixel is the
  same place if it is within half a pixel of it.
- For the photo, `ref` and `put` (its file in `Photos/`) or `hold` (a photo not here yet). A window's content can have
  `hold` too, while its picture isn't here. So can its settings, while they stay on another device.

`keep` (on a page) is a fingerprint of the page as shown here when it was deleted elsewhere while shown here and
this device had no entry of its own for it. Only an edit made here brings it back. Beside it, `keepW` (`{ "<wid>": fingerprint }`) holds each window on that page that was
deleted elsewhere too, as shown here then: an edit here that brings the page back leaves such a window deleted
unless it was changed here as well. A round that deletes a page here notes `keepW` the same way (it stays while the
page is deleted), so that the page's Undo or Bring back doesn't bring back a window deleted elsewhere before it, and
a window tombstone that `keepW` names is kept as long as the page's. Neither is ever written to a file. A
tombstone's `seq` is the first write of this device's file that carried it, and `seen` when this device first held
it.

The parts, versions, and rules belong to the merge (`board-merge.js`).
[BOARD-SYNC.md](BOARD-SYNC.md) explains them, with the section numbers the code cites. A lost
ledger (the browser threw the database away) is rebuilt from this device's own file in the folder; with no file
there, the folder's board is joined as on a first set-up.

**A window's language** (`inst.language`, from 2026.11.28-1) is the window part `language`, the later change winning.
Two rules keep older boards and releases safe. Rule 1: a version is stamped only for a language chosen, or English
chosen after one. A window never given one has an entry with no `v`, so a device that updates never stamps English
over a language chosen elsewhere. Rule 2: a window's language never brings back a deleted window or page. `keep` and
`keepW` always leave it out, and a file's parts leave it out until it has a version, as on 2026.11.27-1. A tombstone
that release wrote, with no `language` in its cover, still covers the window. A device on 2026.11.27-1 reads past the
part. A lost ledger with no file there also loses an English chosen here that no other device has yet. The folder's
language applies.

**Pins** (from 2026.11.29-5) go through the merge as one more page, with the reserved uid `pinned-widgets` and board
id 0, whose windows are the pins. It is never a page anywhere: not in Pages, `settings.boards`, `deletedBoards`, page
notes, or Board history's page lists, and never in a file's `pages`. Its ledger is `link:pinned`, never
`link:mine-pinned-widgets`, since an older tab reads every `link:mine-*` it can't match to a page as a page deleted
here. Every rule a window has, a pin has: a part changed on one side is taken; content changed on both keeps both
(the later stays in the pin, the other becomes a **copy pin**, with the same name and a copy label, closed, at the
original's size); other parts take the later change; an edit the deleting device hadn't seen brings a deleted pin
back; a pin made again over its tombstone (Bring back) comes back on every device; deletions are collected after 30
days; pictures go through `Photos/`. A pin of 21Sketch or 21DocCam in a device file is skipped, so a merge never pins
one.

Two window parts come after `language`: **`pin`**, on a page's window (its pin's `wid`, or null), and **`name`**, on a
pin. Both follow `language`'s rules: Rule 1 (a part that is null and never had a version gets none, so the parts
fingerprint of a board without pins doesn't change) and Rule 2 (neither brings back a deleted window or page). A pin's
back parts are `rect`, `open`, `data`, `conf`, `label`, and `name`: renaming a pin another device unpinned unseen
brings it back, as pages do. Its language doesn't. A page window whose `pin` is set comes back only for content of
its own (`data` or `conf` with a value): a move made elsewhere before the close was seen never brings a closed pinned
window back, nor does Pin… taking its content away, but an older release's typing does. `keep`, `keepW`, and every
tombstone from before stay the same.

An older device's typing in a window pinned elsewhere reaches the new devices as that window's own records. Their
merge moves it into a copy window beside the pinned one: a regular window with that device's copy label, its `wid`
from that version, so every device makes the same one, once. The pinned window keeps showing its pin. The Timer,
Chance, and Traffic Light make no copy, as for any clash: the pin's state is the later one.

A **take** (a switch to another folder's board, or set-up picking a folder with a board) stamps the pins' page into
the new ledger: every pin here joins that board, even one it unpinned, since the device's counters carry over. The
old folder keeps its own copy. From then on the two are separate.

**The theme, accent, text style, default widget language, and Reduce motion** (`settings.theme`, `settings.accent`
and `settings.accentColor`, `settings.letters`, `settings.widgetLanguage`, `settings.motion`) are six more parts, of the
board as a whole, in `link:sync.style` (the text style from 2026.11.17-2, `accentColor` from 2026.11.18-2,
`widgetLanguage` from 2026.11.28-1, `motion` from 2026.12.11-8): `h` is the fingerprint of the value this device has,
`v` its version.
They take the later change, as a page's name does, with no copy and no Board history version. A change made here is a
version whose counter is when it was chosen (`themeAt`, `accentAt`, `lettersAt`, `accentColorAt`, `widgetLanguageAt`,
`motionAt`), not the newest change stamped with it, so that two made apart (one while unlinked, say) resolve to the
later on every device. An
entry with no `v` is a value this device had before it synced with this folder: joining it or switching to it (the
folder's then applies), or a ledger from before 2026.11.16-4, or from before 2026.11.17-2 for the text style (each
device keeps its own until one is chosen on any device, and takes the folder's if one was). It is no change, and
never replaces another device's. Nor is a value never chosen here (no `themeAt`, `accentAt`, or `lettersAt`: the
default, a value from before 2026.11.16-4, or a text style from before 2026.11.17-2) that differs from its entry: one
only received, which a ledger rebuilt from this device's file, written before its last merge, doesn't have yet. A
ledger from before then, which has no entry for it at all, takes a value chosen here since (on the newer release,
before its first round: while Chrome asks to reconnect the folder after the update, say) as a change, at its time.
Linking an empty folder (`seed`) makes this device's a version: one chosen here at its `themeAt`, `accentAt`, or
`lettersAt` (not at the counters this device brings from another folder, which say nothing about when it was chosen),
one never chosen here at the lowest counter there is, 1, with `t` 0, so that when two or more devices set up the same
folder at once, before any has another's file, a choice made on one of them wins on all (of two, the later; none
having chosen: the tie goes by device id). A version with `t` 0 is nobody's change: a device that takes it says
nothing, and one whose own value has no version (an entry with no `v`) keeps its own, unless it is joining or
switching to the folder. Linking the same folder again (`carry`) keeps the entries, so a choice made while unlinked
counts. A choice made after linking while Google Drive is still bringing the folder (`wait`) is this device's own
when the files arrive: joining or switching to the folder, the folder's applies. A value this release doesn't know (a
text style a newer 21Board added, say) is skipped in a file, as any part is.

Reduce motion is a quiet part. It gets a version only once someone turns it on or off. Linking an empty folder gives
it none. Until then no file names it, so a board where nobody has is written byte for byte as before. A choice made
before joining or switching to a folder counts too, at its `motionAt`, when no file there names it. When one does, the
folder's applies. A device on an earlier release reads past `motion` and `sync.style.motion`. Updated, it takes the
choice made elsewhere.

A device on a release before 2026.11.18-2 doesn't know `accentColor`. It reads and writes `accent` alone, always a
value it knows. So it shows Blue for a custom color, and never takes the accent for a change of its own, even in a tab
beside a newer one. Its files have no `accentColor`, which says nothing about it. An accent chosen there shows on every
device: `accentColor` gives way once `accent` no longer goes with it.

A device on 2026.11.16-4 doesn't know the text style: its files have no `letters` and no `sync.style.letters`, which
says nothing about it (never a change, never a reset back to Standard), and it reads past both in a newer device's
file, so the text style chosen on a newer device never reaches it and its rounds stay as quiet as before.

21Board no longer shows the text style. It stays a style part, so devices that haven't updated keep syncing it. An
updated device never chooses one, so it never stamps a version. It takes a later one from another device into
`settings.letters` without a word, and writes it on in its own file.

A device on 2026.11.27-1 doesn't know the default widget language or a window's language, in the same way. A copy it
keeps from a clash opens in English. A copy it deletes after losing its ledger and its own file can come back. So can
a window or page deleted on two devices, when it merges both deletions first. So can a page it deletes beside text it
showed that lost a clash, or just after an edit it hadn't sent yet. Its rounds fail while it holds a note in two
versions that each include a later change by the other's device, until it reads an updated device's file. When it
puts back a page's scale, it takes each window there for moved, to the same place, which can undo a move made
elsewhere meanwhile. Once updated, it takes that place for the same one. Each linked device writes its file once after
it updates to 2026.11.28-1, since the new style part changes the file's fingerprint. Nothing in the board changes.

A vector is written with its devices in sorted order, in files and in the ledger, so that the same version joined
from the same devices in another order (two or more devices setting up one folder at once) is the same text and
causes no write.

Calendar links on several devices with the same release write equal values, which never clash. A link's update on one device and a mark on
another, before they exchange, make a labeled copy, as any content changed on both does.

Comparing versions: one is older than another when the other's vector includes it, or when the other includes a
later change to that part by the device that made it (a device's changes to a part follow one another, each made on
what it showed then; one that lost was kept as a copy by that device at once). So a version that joined other
devices' vectors in (made when a copy was kept, content emptied on one side, or equal values met) is replaced by
its device's next change, which is no clash with that device's own older value; its vector joins that change's.
Two versions can each include a later change by the other's device. A note cleared on one device shows the other
device's older text, while that device keeps its newer text as a copy. By that rule neither would be left, so the
note is cleared, at both vectors, and the newer text stays in its copy. Any other part takes the later.

First/Then's old photos, moved by the board (from 2026.12.25-3), are no change of anyone's. The version keeps the device
and time it had, and its vector counts the move under `moved`, such as `{ "ab12cd34ef56": 1794460416170, "moved": 1 }`. So
two devices that move the same content make the same version. Any change made without seeing the move replaces it, and
its old photos are moved again. An image the move put in Mine has `moved` as its device, and a deletion of that image
always covers it. If the ledger's fingerprint isn't the content that was moved (`mv`), someone changed it too, and it's an
ordinary change.
A deletion covers a version the same way (its device's change at that counter, or a later one, was seen). Its
cover also holds the deleting device's own counter at the deletion, so it covers every earlier change that device
made: its own older version of the page or window, still in another device's file after the page came back with
another device's version, say, never brings it back (the same format, read the same way by earlier releases).
It also covers text shown here that then lost a clash and still waits for its copy. For a page, it covers the making
of that copy too, so a copy made meanwhile on another device doesn't bring the page back. A page brought back after
such a deletion, by Undo on another device or by Put back once the deletion went out, has the newer text only. The
older text gets no copy. Board history still has it.
Deleted on two devices, a window or page stays deleted if one of them saw every edit that would bring it back,
whichever deletion came last. A labeled copy's versions are the copy's own: made by `cp<hash of the copy's wid>` (14
characters, so no device's, which has 12), with the copied version's counter and time, the same on every device that
makes it. A deletion of a copy covers them at the largest counter there is. The device that deletes it had the copy,
so it saw it made, even if a lost ledger stamped the copy again as new. In a first round (linking again, a rebuilt
ledger), a page or window missing here is taken from the other devices' files, not from this device's own, whose
older version of it mustn't come back as a clash. A first round deletes nothing, so a page deleted here while unlinked
comes back from them. A window deleted from it before, while linked, stays deleted. Its tombstone is kept.

**Deletions are forgotten** (`gc`, at most once a day, when every device file in the folder could be read): a
tombstone goes once this device has held it 30 days and every device it has seen in the folder shows it (its file
has the same deletion, or doesn't have the page or window and has merged this device's write that first carried
it, or the device was erased and its file is gone, or its file has been missing for a year). It is then noted in
`link:sync.dropped` for 30 days more, so the files that still hold it don't bring it back here, and it counts as in
this device's board when deciding whether an old device file can go.

**The folder** holds:

- one file per device, `21Board (<this device's name>) [<4 id characters>].21board`, written only by that device.
  It has 8 id characters when another device's file has that name. Google Drive's copies, `… (1).21board`, are
  read too;
- `Photos/`;
- `Board history/`;
- `About this folder.txt`;
- in labs, one small file per open device with Live sync on, `21Board live [<device id>].json` (see "Live files"
  below). Older builds leave it alone, since it doesn't end in `.21board`.

Google Drive may make a `Photos (1)` or `Board history (1)` beside the first. 21Board reads both. It writes
`About this folder.txt` again when the one there says something else.

Other files are left alone. A renamed device (set-up's last step, or Settings → Board Sync) writes its file under
the new name at its next write, then deletes the old one.

**A device file** is an all-pages backup (see "The .21board file": Import opens it) with, for each page's `board` and
each instance, `v`: the version of each part; instances also carry `wid` (and `copyOf` on a labeled copy, and `language`
for a window in another language), boards `pos`; content clash versions not yet settled go in an instance's `pending`;
and a top-level `sync` block. A pinned window carries `pin` and `v.pin`, and a top-level `pinned` block holds the pins,
each written as a page's instance is, with `name` and its parts' versions, its content always, and the pins'
page's own version (`v.exists`) and its tombstones (`gone`, never in `sync.gone`). A device whose ledger has no
version of the pins' page writes no `pinned`, and no `pin` on any window. Pictures of 32,768 characters or more in
windows' content are named in `Photos/`, not held. Smaller ones stay in the file. See "The .21board file". While a deleted page's Undo is offered, a part changed on
it since the last round goes in the file with no version.

```js
"sync": { "v": 2, "dev": "k3j9a1b2c3d4", "folder": "f7q2m9x0c1d4", "name": "the laptop",
          "seq": 1794460416170, "write": "q7c2m0x1", "at": 1794460416170,      // seq orders this device's writes; at is its clock, shown to people only
          "merged": { "<dev>": <seq> },                                        // the newest seq of each other device this file includes
          "gone": { "pages": [{ "uid", "exists", "cover" }], "windows": [{ "page", "wid", "exists", "cover" }] },   // deletions
          "left": null | { "at": … } | { "at": …, "erased": true },              // Unlink, Erase everything
          "style": { "theme": [by, {dev: n}, t], "accent": [ … ], "letters": [ … ], "accentColor": [ … ], "widgetLanguage": [ … ], "motion": [ … ] },   // the versions of the top-level theme, accent, text style, default widget language, and Reduce motion (one with none says nothing about it)
          "sum": "9be0c3…" }                                                   // the first 32 hex digits of SHA-256 of the file with "sum": ""
```

A device file is merged only if:

- it parses;
- `sync.v` is 1, 2, 3, 4, 5, or 6. A newer one shows *Update 21Board*. From 2026.11.18-15 every device file is 2, since it may
  name pictures in `Photos/`. An earlier release merges only 1, so it shows *Update 21Board*, merges nothing from
  such a file, and never tidies `Photos/` meanwhile. 21Board still reads files from earlier releases, pictures and
  all. From 2026.11.29-5 a file is 3 once the board has had a pin in that folder, and stays 3 there. Otherwise it is
  2, byte for byte the file 2026.11.29-4 writes. `pinned` and the `pin` and `name` parts are read only from 3 on.
  From 2026.12.25-2 a file is 4 while it has one of the teacher's own images: in Mine, in a window's or a pin's
  `b21pics`, or deleted from Mine. It's read as a 3 is. An earlier release drops an image from This or That, Task
  Timer, or First/Then's My cards when that window changes there, so it must not merge such a file. From 2026.12.25-3 a
  file is 5 while a version in it has a move (`moved`, see "Comparing versions", above). It's read as a 3 is too.
  2026.12.25-2 would take the move for a device's change, and a change of its own for a clash. From 2026.12.30-2 a file in
  Chrome is 6 while a content names one of the teacher's own images, which it never carries there. It's read as a 3 is.
  2026.12.30-1 would write that content over its own, image and all. A file in a folder is never 6. A device on 2026.11.29-4
  or earlier shows **Update 21Board** once the board in the folder has a pin, one on 2026.12.25-1 or earlier once it has
  one of the teacher's own images, and one on 2026.12.25-2 once a First/Then photo has moved. Until it updates, it takes
  nothing from the newer devices: not the pins, and not their pages or windows. Its own changes still reach them, since
  they merge its file as before. What it types in a window pinned elsewhere shows there as a copy beside it. It removes
  nothing it can't read: no tidying of `Photos/`, no tombstone collected, no file deleted. So nothing is lost, and it
  takes everything once it updates. A device file is no backup of pins or images for an older release: it can't read a 3,
  4, 5, or 6 file at all;
- its parts have the expected shapes, ids too (a malformed page or window is skipped, never taken for a deletion);
- its checksum matches (a file cut short, or mixing old and new bytes, can still parse);
- its `seq` isn't older than the one merged from that device.

One that fails is read again 30 seconds later even if its size and date stay the same. A device's file is
written only when its parts changed (never for bookkeeping alone), at most every 20 seconds, at once when 21Board
is hidden; its photos are put in `Photos/` first. A window opened for a picture or video link pasted or dropped on
the board holds the write back until its widget has saved it, for 30 seconds at most, so other devices never get
it empty. A file with this device's key that this device didn't write (a copied profile) is merged, and both
installs take new ids. Another device's file is deleted only once it says it
left, 60 days after, and everything in it is merged here, and only as it was read: one whose size or date changed
since (a device that linked again, say) is read again first. The last write before *Change…* (to the folder it
leaves), *Unlink*, or *Erase everything*, the one with `left`, also carries the pages deleted here whose Undo is
still offered, as deletions: otherwise the folder left would never hear of them (*Change…* starts a new ledger for
the next folder, *Erase everything* clears it), or only once this device links it again (*Unlink*).

**`Photos/`**: each background photo and each picture in a window's content once, as the picture file itself (its
bytes, not base64), named `<the first 32 hex digits of the SHA-256 of its bytes>.jpg` (or `.png`, `.webp`, and for a
window's picture `.gif` or `.avif` too). Pages and windows with the same picture share the file. An animated GIF,
PNG, WebP, or AVIF is the same bytes, so it still moves. A write puts each picture there first if it isn't there
whole (and again if it is over 3 days old and this device has just started naming it, so tidying can't take it); if
that fails, the write fails and no file names it. A picture the last write named (`link:sync.pics`) isn't looked at
again, so a write for typing in a note touches nothing in `Photos/`. The fingerprint is worked out once per picture.
A device reads a picture another device's file names when that content wins, from `Photos/` or a `Photos (n)`
beside it. The file is checked as an imported photo is: a plain fingerprint name (no paths), its type by its first
bytes, its bytes' SHA-256 matching its name (so half a file still arriving isn't used), under 16e6 characters as a
data URL, and it must open. A background photo is a JPEG, PNG, or WebP of about 6.5 MP at most. A window's picture
must be the type its name says, at most 50 MP, and at most 5 MB if it moves. Whether it moves, and its size in pixels
where its header shows it, are read before it is decoded. The content made with it must have the
fingerprint the file gives (`vh.data`). Until it can be used, the page keeps its photo and the window keeps what it
shows. A window new to this device waits, whole, for its picture. Settings says so after 10 minutes. One that isn't
good is read again 30 seconds later, or once its size or date changes.

A teacher's own images (*The teacher's own images*, below) are files here whatever their size: every one in Mine, and
every one in a window's `b21pics`. An image in a window's settings stays in the device file. In Chrome, no image is in
the file.

`tidy`: a picture that no device file and no Board history copy in the folder names (Google Drive's own copies,
`<fingerprint> (1).jpg`, never are) is deleted when its date is over 7 days old and this device has found it so on two
looks at least an hour apart (`seen`; a note over 2 days old is taken afresh). So a copy made before a picture was
removed still opens whole. A look happens at most once in 20 hours (`at`), after a full round, not while any device
file or history copy in the folder can't be read or no device file was found, and not in the first `LINK_ARRIVE_MS`
(10 minutes) after 21Board opens, the device wakes, or the folder comes back. A copy never changes, so each device
reads each one once and keeps what it names in `copies`, by its name, size, and date. A `formatVersion: 1` copy names
nothing, so only its first bytes are read. Every copy from before 2026.11.18-15 is one. A picture this device's file
names that is missing from `Photos/` is put again at the next round. Other files in `Photos/` are left alone.

`link:live` (from Live sync, see README, "Live sync"), written through the Writer:

```js
{ v: 1,
  auto: true | false,                              // labs: the Live sync switch, with Board Sync or Board in Chrome on. Missing means on.
  met: { "<device id>": <when last live with it> },   // labs: up to 8, newest first. A device's first time shows "Live with …."
  wrong: { day: "Tue Dec 08 2026", n: 0 },         // labs: wrong codes today, by this device's own count. At 3, it stops dialing until the next date.
  pair: null | {                                   // a pair made with a code. A pair made through the folder or Chrome is never saved.
    dev: "m2k8c0x1q9a3", name: "the smartboard",   // the other device's key and name
    board: "f7q2m9x0c1d4",                         // the board id both share (link:sync.folder)
    key: "<base64url>",                            // the 32-byte pair key from the code's proof. Never leaves the two devices.
    pid: "<base64url>", room: "<base64url>",       // two names made from the key: pid finds the pair again, room is kept for later
    role: "host" | "guest",                        // host showed the code, guest entered it
    code, codeAt,                                  // guest: the host's code, to find it again through the matching service
    at, seenAt } }                                 // when they paired, and when they last met
```

`v` stays 1. Stop, Forget, and Erase everything set `pair` to null. Turning the switch on forgets it too, since the
switch is the mode with Board Sync or Board in Chrome on. A device with no folder still keeps `link:sync` and its
ledger. Live sync uses Board Sync's rounds. The other device's file joins every round, whether the board syncs
through a Drive folder, Board in Chrome, or neither. With neither, this device's own file is kept in memory in place
of a folder. The other device's file lives only in memory, and it names its pictures as a folder file does, by their
`Photos/` names. A round reads it only while its board id is this device's `link:sync.folder`, or during Live sync's
first meeting, so it never decides which board a folder gets. A picture it names is asked for over the channel, as a
folder's `Photos/` is read. A live write's id starts with `L`. Its seq is the larger of the last seq plus one and the
time now. Only a write to a Drive folder sets `lastBackupAt`.

On the wire, the board goes over the WebRTC data channel `21board-live` as each device's own Board Sync file, gzipped
and sent in chunks. Before the proof, only `hello`, `spake`, `mac`, and `bye` are allowed. A file is taken only from
the proven device, only with its own device key, only for the shared board after the first meeting, and only when its
seq is newer. It goes through the same checks as a folder file, and up to 20 MB gzipped. A background photo or a
window's picture goes by its `Photos/` name: `want` asks for it, and the other device answers with `pic` and its
bytes, chunked as a file is, or `none`, one at a time. A `pic` is taken only when it was asked for, and only up to
12 MB. At most two files and two pictures arrive at once.

The file is as one in a folder, from a device in Chrome too: every image, picture, and background photo is in it or
named, Mine too, and its `sync.v` is never 6. `vh.data` is the fingerprint of the whole content. Where a content has
images in `b21pics` and names another picture too, `vh.bare` is its fingerprint without them, for a reader in Chrome.

A file goes at each change, with no wait. `h` in its header is a fingerprint of the board alone, without the images. A
device whose board has the same one after merging sends no file back until changes rest for 1.5 s.

A window's moves go over a second channel, `21board-now`, with no order and no resends. The guest opens it once the
proof is done, if both `hello`s say `now: 1`. A message is under 600 characters:

```js
{ op: "move", p: "<page uid>", w: "<window id>",
  s: 0.8, r: [x, y, w, h],      // the page's Size there, and the window's place at that Size
  n: 412,                       // a count that only goes up: an older one that comes late is dropped
  e: 0 | 1 | 2 }                // still moving, dropped, or called off. 1 and 2 also go over 21board-live
```

The other device draws it and saves nothing. The drop is saved by the file that follows. If none comes in 3 s, the window
goes back to its saved place.

While a window's edit interface is open (`Board21.editing`), this device's files hold the window as it was when the edit
began. The records here hold each change as always.

**Live files (labs).** With Board Sync on and the Live sync switch on, each open device writes its own small file in
the folder's root, `21Board live [<device id>].json`, so the two devices find each other with no code. Only its owner
writes it, with the same write as its device file, so it bumps no seq and starts no round on any device. Never
exported, never in Board history or a backup, and not named in `About this folder.txt` yet.

```js
{ format: "21board-live", v: 1,
  about: "21Board’s Live sync uses this file to find this board’s other open devices. It holds none of the board.",
  dev: "3fa9c01b7e22",                  // this device's id, as in the file's name: 12 of 0-9 and a-z
  board: "f7q2m9x0c1d4",                // link:sync.folder
  name: "the laptop", big: false,       // this device's name, up to 60 characters. big: it's a smartboard
  lv: 1, lmin: 1,                       // the Live sync versions it speaks. A device outside them shows an update hint
  pub: "<base64url, 87 characters>",    // this page's ECDH P-256 public key, new at each start. null once deleted
  open: true,                           // false once the page closes
  dial: true,                           // false after 3 wrong codes today: other devices knock it instead
  n: 7,                                 // one more at each write. The newest version of a record counts
  knock: null | { for: "a07d55e1c904",  // a code this device holds for one other device, as the matching service wrote it
    code: "K7WA", seed: "<32 bytes, base64url>", pid: "<16 bytes, base64url>", until: 1765212345678 },
  at: 1765211505678 }                   // when it was written, by the writer's clock
```

It's written at a start (page load, Board Sync links, the switch turns on, or another tab takes over), at a knock, at
an early release, every 11 hours, and when the page closes. At most once in 5 seconds and 12 times an hour. Unlink,
Change folder, Erase everything, and the switch off delete it. A device reads another's file only when it's at most
4 KB and valid, names this board, says open, was written within 12 hours, and its device has a device file that isn't
marked left. A file 60 days old is deleted by the daily tidy, only if it hasn't changed since it was read. A
`(1)` copy is Google Drive's. The newest version counts, and its owner deletes its own copies.

**In Chrome** (labs), with Board in Chrome on and no Drive folder, the same record is kept in Chrome Sync. It goes through
the Helper's `put`, as a device file does, under its file's name and two ids of its own:

- **Its key** is `l` and a fingerprint of `21board-live <device id>`, 12 characters in all. A device's own key never
  starts with `l`. A reader takes a record only when its key fits the device id in its name.
- **Its board id** is `live` and the board's id. So every release leaves it alone: it's on no board of theirs, and its name
  isn't a device file's.

A device looks as soon as the Helper says that something came, and every 10 seconds. It writes two a minute at most, and
none while a save of the board waits for its next try. A device whose record is gone writes it again. As the page closes,
the record says `open: false`. *Turn off* on any device, a folder linked, another board in Chrome, *Erase everything*, and
the switch off delete it. While IT pauses Board in Chrome, nothing is read or written, and live sync ends. A record 60 days
old goes, whichever board it's for.

The pair key of a pair made this way is `HKDF-SHA256(ECDH(my private key, their pub) ‖ seed, salt: the board id,
info: "21board-live/1 auto|<lower device id>|<higher device id>")`. `pid` and `room` come from it as a remembered
pair's do. Only the two devices a knock names can work it out, and only while they can read the folder, or the board in
Chrome. The private key never leaves the page and is never saved. The public keys and seeds are in that place, and the
proof is the remembered pair's: both nonces and both DTLS fingerprints, under the key.

### `link:chan` (this device only)

Board in Chrome's record (see README, "Board in Chrome"). Never exported, never in Board history. A device without the
21Board Helper never has one.

```js
{
  state: "none" | "live" | "offer" | "off" | "erased",   // live: Chrome carries this board. offer: a board waits for a tap. erased: after Erase everything
  board: "k3j9…",         // the board in Chrome this device uses or is offered (b21.b's id)
  from: "the Chromebook", // the device the offered board came from. "" when it has no name, or this device's own
  fresh: true,            // a brand-new device, which takes a board with no taps
  startAt, readyAt,       // its first start, and the Helper's first answer here: nothing is written to Chrome for 10 minutes after it. That session counts them itself, so a changed clock doesn't matter
  seen: false,            // it has seen a board in Chrome, so it never puts a new one there
  told: { first: true, offer: "k3j9…" },   // the messages it gave: the first save ("due" until it's saved), and this board's offer
  moved: false            // Board Sync gave this device another board since. After Unlink, that's the one it keeps
}
```

The offer's choice, *Use the laptop’s board* or *Add these pages*, waits in `link:sync.chanWant` until the round that
decides it, so it holds in every tab and after a reload. In Chrome, a device writes only to the board in `b21.b`, and a
file there never changes its board's id.

A new device takes the board only while its one page is empty, whatever its name, size, or color. A closed window that
holds something counts as work, so that device is offered the board. When a Drive folder is linked, a ledger from Chrome
counts as never synced, and this device's pages join the folder's. While Live sync's first meeting decides which board this
device keeps, Board in Chrome waits for it.

### Board in Chrome's items in Chrome Sync

The 21Board Helper keeps them in `chrome.storage.sync`, which only its background page reads. Every key starts with
`b21.`. For a second 21Board address, the host and a colon come first, such as `tylerloch.github.io:b21.b`. A device
file is the same file Board Sync writes to a Drive folder, gzipped, in base64, in chunks.

| Key | Holds |
| --- | --- |
| `b21.b` | The board in Chrome: `{ v: 1, id, name, at, by }` |
| `b21.off` | While the teacher has it off: `{ at, by }`. Nothing else is kept then. The Helper deletes any other item that arrives. |
| `b21.h.<dev>` | A device file's head: `{ f: 1, n, s, t, c, k, gz, seq, at, b }`. `n` its file name, `s` its size, `t` when written, `c` its chunks, `k` its hash, `gz` its gzipped size, `b` its board. |
| `b21.c.<dev>.<i>` | Chunk `i` of the gzip, in base64, 8,100 characters at most |
| `b21.h.l…`, `b21.c.l….0` | labs: a live file, one an open device (*Live files*, above) |
| `b21.p.<pid>` | A panel's device key: `{ id, at }`. The Helper has it ready. 21Board doesn't write one yet. |
| `b21.ping.<rid>` | The Helper's status page's ping: `{ at, n }` |

`<dev>` is the device key from `link:state`. Chrome allows 100 KB and 512 items in all, and 8 KB an item. A device
file over 20 KB gzipped isn't written.

**Pictures** aren't kept in Chrome.

- **The teacher's own images.** A window's content and settings go without `b21pics`. They still name each image, so a
  device without it shows 🖼️ there. Images in Mine, their names, and their deletions aren't in the file.
- **Any other picture or PDF** in a window's content is named, as in a folder, but whatever its size. A window whose
  picture isn't on a device doesn't open there, and one already there keeps what it has. A picture deeper in the content
  than a field of a field keeps the whole window out of the file. Settings with a picture aren't in the file.
  They stay on their device.
- **A page's background photo,** and how it's shown, aren't in the file. Each device has its own.

Live sync brings all of them to the live device, by its own file. They stay there after, and never go in the file for
Chrome.

**One version, one fingerprint.** In Chrome, the fingerprint of a content or of settings leaves `b21pics` out. So a version
has the same one on every device, with or without the images. A file from 2026.12.30-1, which names them, reads the same.
In a folder, the fingerprint is of the whole content, as always, and the files are too.

A device that moves between the two turns its ledger's fingerprints at its first round there, and `link:sync.bare` says
which kind they are. Linking a folder with another board starts a new ledger instead. *The teacher's own images*, below,
has how a device keeps its own.

A live device's file is read the same way, whichever kind its writer keeps. An image it carries, for a content here that
names it and lacks it, is written once, as the same version. So nobody has a change to send.

**When Chrome is full,** a device makes room for its own file. It removes the files of devices that left, then those not
saved for a day, oldest first, and only as many as it needs. It never removes a file with anything it lacks. A device
whose file is gone writes it again when it's next used.

### `media:<b>:background` and `media:<b>:background-look`

```js
// media:<b>:background — the picture
{ data: "data:image/jpeg;base64,…", w: 2560, h: 1707, bytes: 412345, name: "class.jpg", addedAt: 1762713600000 }
// media:<b>:background-look — how it's shown
{ on: true, fit: "fill" | "whole", focus: { x: 0.5, y: 0.5 }, fade: 0 }
```

`on: false` keeps the photo but doesn't show it: Settings → Appearance → Background treats the photo as one of its
choices, so picking a color hides the photo and picking *Photo* shows it again (over the color picked last).
`fill` covers the board (cropped), `whole` fits all of it with the board color around it; `focus` (0–1 from
the top-left) is the part that stays in view when cropped (the CSS `background-position`); `fade` (0–0.7)
blends it toward the board color. Everything about the photo is in these two records, none of it in
`board:<b>`; without these records the board shows its color. With Board Sync the photo is part of the page, like
its color: putting one on, changing how it is shown, or removing it reaches the other devices (the picture itself
goes through the folder's `Photos/`).

Chosen in Settings → Appearance → Background → *Photo…*, then shrunk on the device (long side at most 2560 px,
short side kept at 1440 px or more so panoramas stay sharp, about 6.5 MP at most) and saved as a JPEG
(usually 0.2–0.9 MB), or as WebP/PNG if it has transparency (a logo), so the board color shows through. It covers the 16:9 board, not the shaded
margins, or the whole window on the *Fill* board shape.

Media records are kept apart from the small records on purpose. Anything that copies boards between
devices with tight size limits, such as a sync through a browser extension, can skip `media:*`
and let each device set its own photo. The board still works without it.

### `inst:<b>:<widgetId>:<n>`

```js
{
  widgetId: "timer",
  n: 2,
  open: true,                               // false = window closed, data kept
  rect: { x: 40, y: 60, w: 380, h: 300 },   // OUTER window rect in CSS px, incl. the 40px title bar
  z: 7,                                     // stacking order; highest = front. Another device's comes along with a change
  maximized: false,
  createdAt: 1762713600000,
  wid: "timer@1762713600000",               // which window this is, on every device (Board Sync)
  copyOf: null,                             // or, on a copy kept from a clash: { wid, from, name, at } (below)
  language: "es",                           // optional: "es" | "ru" | "uk". Absent means English
  pin: "name-picker@1794460416170"          // optional: the pin this window shows (below)
}
```

`pin` is the `wid` of the pin the window shows. Its content, config, and language are the pin's, and this release never
writes its own `data:`, `conf:`, or `language`. Pin… moves them into the pin. An older release may still write them:
that is the window's own content, and Board Sync and Board history keep it apart (below). A window whose pin isn't
here (an orphan) shows its own content, as a regular window.

`language` is the window's language, chosen in its menu, or the default widget language when it opened. `"en"` is
never written. Only a widget that lists the language uses it. Reset keeps it, and so do templates. With Board Sync it
is the window part `language`, the later change winning. A window never given one has no version. A window's
language never brings back a deleted window or page.

`wid` (`^[\w.@~-]{1,120}$`) is the window's identity across devices: `<widgetId>@<createdAt>` when it is made, with
`.2`, `.3`… if that is taken on the page. Reopening a closed window, going back in Board history, *Put back*, and
Import › *Replace* keep it; Import › *Add* gives each window a new one (and a `createdAt` of its own). A window
without one (from before) gets its default the first time Board Sync looks at the board; of two windows with the
same `wid`, the higher instance number gets a new one. A `wid` is never the name of something every JavaScript object
has, such as `constructor`, and neither is a page's `uid`, since both are keys of the ledger's objects. A window or page
with one gets a new id the same way. `z` is this device's own: Board Sync never takes another device's.

`copyOf` marks a copy that Board Sync kept when the same window's content was changed on two devices at once: `wid`
is the original window's, `from` the device whose version this is (its Board Sync id), `name` that device's name,
`at` when that version was made. Its title bar shows "Copy · 9:41 AM". It becomes `null` once the copy is moved,
resized, or changed, and the copy is then an ordinary window.

`rect` is where the teacher *put* the window, in **layout space** (below). It only changes when
the window is moved or resized, never because the screen changed.

#### Layout space

Window rects are in **layout px**: the CSS px the window's widget sees. They are drawn on screen with one
zoom factor, so the board looks the same everywhere:

- **Widescreen, a 16:9 board** (`shape: "16:9"`, the default): the board is `1920/scale × 1080/scale` layout px
  (2400 × 1350 at the default 80%). It is drawn as large as fits the window (zoom
  `min(screenW / boardW, screenH / boardH)`), centered left-to-right and top-aligned; the rest of the
  window is lightly shaded. Windows are kept inside the board, so every screen shows the same
  arrangement. Pointer movement is divided by the zoom, so drags follow the finger.
- **Fill** (`shape: "free"`; Settings → Appearance → Board shape): the board is the whole window at zoom = `scale`. Windows that don't
  fit a smaller window are moved inside when drawn (their saved rect is kept).
- In a Home Screen app on an iPad or iPhone, both shapes keep at least 32 px clear at the top of the screen and 24 px at
  the bottom, so `y = 0` is just below the status bar. Saved rects don't change.
- **Scale** (`scale`): how big windows, title bars, and menus are, as on a 1920 × 1080 screen (at 1.0, a
  window's CSS px are screen px there). Changing it multiplies every rect's position, width, and content
  height by `old/new` (the title bar stays 40 px), so windows keep their place and content area on the
  board, their contents are drawn bigger or smaller, and fixed-shape widgets keep their exact shape. Board chrome (menus,
  the Widget Picker, Settings, toasts, dialogs) is drawn at this scale too.
- Resize handles and the focus ring stay at the board's scale even when the board is drawn smaller
  (up to 2.5×); snap reach and push-to-overlap are measured in screen px.

A board saved before `scale` existed (its rects are screen px, or px of the earlier optional
`layout`) is converted once on load: that space (grown to contain every window) is fitted into the
16:9 board with one uniform factor, centered, so the arrangement looks the same on that screen.
Exports write the board's `scale` and `shape`, and the space the rects are in as `viewport`.

### `data:…` and `conf:…`

Any JSON value the widget saved. Each widget sets its own format; document it at the top of the
widget's script. No record means nothing saved (`null` in the SDK).

Save keys in data and config, never the words shown, so a window shows its words in any language. Two widgets keep
words for older releases: First/Then saves `label` and `category` in English and draws from `id`, and Weather saves
`advice` and `label` in English and draws from the tier and the date.

First/Then (`first-then-board`) saves `{ first, then, firstDone, thenDone, undo, day, recent, pairs }`. A
card is `{ id, label, icon, category }`, drawn from `id`. `undo` is the cards and checks before each of the last 20
changes, oldest first, each as `[first id, then id, firstDone, thenDone]`. `day` is the date of the last change,
`YYYY-MM-DD`. `recent` is the ids of the last 10 cards the window used, newest first, from the picker or a pair.
`pairs` is the menu's pairs in order, up to 10, each `[first id, then id]`. A new window starts with three pairs,
`[["classwork", "free-play"], ["clean-up", "playground"], ["math", "snack"]]`. A window saved without `pairs` shows
those three, and one without `recent` opens its picker on All. Then waits for First, so a `thenDone` without
`firstDone` shows as not done until the next change saves it as `false`. A release before 2026.12.01-38 shows the
first five pairs and keeps only those when it saves.

Its config is `{ sound, daily, pencils }`, each on unless it's `false`. The window always uses the board's accent. A
`theme` from an earlier release is ignored. It stays in the config or content until that is next saved. `daily` is Clear
each day. While it's on, checks from an earlier `day` show as none, and Undo starts empty. Each device compares `day`
with its own date. A window saved by an earlier release also has `sound`, `theme`, `motion`, `themeTrayOpen`, and
`doneTrayOpen` in its content. None is read, so it has Sound on until its config says otherwise. An older release
ignores `day`, `recent`, `pairs`, `daily`, and `pencils`, and drops them when it saves. So a window an older release
saved loses its pairs and shows the three starting pairs.

A First/Then window with a teacher's own cards (My cards, from 2026.12.01-33) also saves `mine`, up to 12 cards in the
order made, each `{ key, name, emoji, picked }`. `key` is `mine-` and 4 to 24 lowercase letters or digits, never shown.
`name` is the name as typed, 40 letters at most, or `""` for none. `emoji` is the card's picture: an emoji, or one of the
teacher's own images, such as `img:078e7b016699294cb70daee5`, whose bytes are in `b21pics` (*The teacher's own images*,
below). `picked` is `true` when the teacher picked the picture, and `false` when it came from the name and follows it. A
card saved before 2026.12.25-3 has none, and counts as picked. A teacher's card is its key in `undo`, `recent`, and
`pairs`, and on the face `{ id: key, label: name, icon: emoji, category: "Mine" }`, its `label` `"Picture"` when it has no
name. A window with no cards of its own saves no `mine`. A template or a pin never keeps it. Pin… says so, and first keeps
a Board history version with them (`reason: "pin"`). Pinned, the window saves its content again without them, and Classwork
and Free choice take their places. Anything else is dropped: cards past 12, a key of another form, and a name that isn't
text. An older release shows a teacher's card as Classwork on First and Free choice on Then, and drops `mine` when it
saves. Board history brings the cards back.

**Photos from before 2026.12.25-3.** A card's photo was a field of its own, `"pic:<key>"`, a `data:` URL of a WebP
512 × 512 at most, and the card had no `emoji`. Where the browser couldn't make WebP, it was a JPEG, or a PNG when it was
see-through. When a window with one opens, or gets such content from Board history, an import, or a device on an older
release, the board moves it:

- The card's `emoji` becomes the photo's `img:` string, with `picked: true`. Its bytes go in `b21pics` as they are, and
  the old field goes. So every device makes the same content.
- The photo goes in Mine with the card's name. One in Mine already keeps its name there. One deleted from Mine stays
  deleted (`settings.deletedImages`).
- It's no change of anyone's: no Undo step, and no clash. The record says so (`mv`), and so does its version in Board
  Sync ("Comparing versions", above).
- The images are saved first. With no room for one, the window's photos stay in their fields and show. The next open
  tries again. In the dev window, nothing moves.
- One that isn't a PNG, JPEG, GIF, WebP, or AVIF `data:` URL of 4 MB or less is dropped.

A First/Then window where the student chooses Then (Choices, from 2026.12.01-35) also saves `choices` and `chosen`.
`choices` is 2 or 3 card ids in the order the teacher ticked them, a teacher's own cards too. `chosen` is `true` once
the student picks one, and `false` until then. Until a pick, `then` is the first choice, so an older release shows a
card. After it, `then` is the pick. Start over sets `chosen` back to `false`, with the first choice on `then`. With
Clear each day, a pick from an earlier `day` shows as none, as checks do. A pair takes the choices off. While there are
choices, each `undo` step is `[first id, then id, firstDone, thenDone, choices, chosen]`. A window with no choices saves
neither field, and its steps keep four items. On reading, `choices` keeps the first three ids the window knows, once
each, and fewer than two is no choice. `chosen` counts only when it's `true` and `then` is one of the choices. A step
with six items needs 2 or 3 known ids and a `true` or `false`, or it's dropped. An older release shows the first choice,
or the pick, on Then, and drops `choices`, `chosen`, and the six-item steps when it saves.

First/Then's cards are the picture cards, `widgets/cards.js`, which the Task Timer and To Do load too. Each card there has a
`key`, its picture, its group, its usual minutes for the Task Timer, and its words in four languages (WIDGET-SDK.md,
"Picture cards"). Content saves the key, never the words. A First/Then card's `id` is its key. A card saved by an
earlier release keeps its key and shows today's picture and name, so a saved Quiet corner, Reading book, or Art &
coloring shows Calm corner, Reading, or Art. Its `label` takes the new English name the next time it's saved. An older
release shows a card it doesn't know, such as Nurse, as Classwork on First and Free choice on Then. Warm cocoa
(`hot-cocoa`), Sand castle (`beach`), and Swim time (`swimming`) are gone from 2026.12.01-38. A First/Then window shows
one as Classwork on First and Free choice on Then, and drops it from `recent`, `pairs`, `choices`, and `undo`. A Task
Timer activity saved with one keeps its name and emoji.

The Picker's content has `shown` too: the id of the last pick, groups, or bracket whose show the window that made it
finished. Only that window saves it, and only while it shows a pin. The pin's other windows keep what they showed
until then, so no window gives away a pick before its show ends.

The Task Timer saves `{ totalMode, totalMinutes, tasks, activeIndex, secondsLeft, running, endsAt, alarm, undo }`, with
`endedAt` and `startedOn` when they're set. An activity is `{ emoji, name, minutes, color }`, its name saved with its
emoji in front, such as `📖 Reading`. Its emoji is any one the Symbol Picker gives, a keycap or a flag too. An older
release shows ⭐ for those, or its card's picture. With one of the teacher's own images, the name starts with 🖼, which an
older release shows. An activity left with no name is saved as its emoji alone. Its window
then shows Activity in its own language. All done is the last activity at 0 with no alarm. +1:00 gives an activity up to
60 minutes more than its own, so `secondsLeft`, and a running `endsAt`, can reach that far. Its saved minutes never
change.

`alarm: true` is time's up: the activity at `activeIndex` has ended, and the next one waits for Start. It's never on the
last activity, which ends on All done. An older release's time's up there opens on All done. `endedAt` is when an
activity's time last ran out: at time's up, at All done, and while a next activity Keep going started runs. It goes once
the teacher changes something. Time's up! shows for 10 seconds from it. At time's up and All done, a Traffic Light turns
red from it. With Keep going, the light follows the next activity. `startedOn` is the Board Sync device where Start was
tapped, while it runs and at time's up, as the Timer's.

Its config is `{ sound, warn, warnSound, autoNext, ring }`. `sound` is `chime`, `beep`, `bell`, `marimba`, `gentle`,
`alarm`, or `off`, and Chime when none is saved. `warn` is the warning in minutes, 0, 1, 2, 5, or 10, and 2 when none is
saved. `warnSound` is the warning's soft tone, off at first. `ring` is how long the sound rings, *Rings for*: `0` for
once, `10`, or `30` seconds. Missing or anything else reads as `10`. An older release keeps it and rings for 30 seconds.
`autoNext` is Keep going. It's on unless it's saved `false`. board.js reads it the same way for a Task Timer on another
page. An older 21Board reads none as off, so a Task Timer saves `true` when it opens with none. A Task Timer from before
has no config, and reads each default.

`undo` is the content before each of the last 20 changes, oldest first, `[]` when empty. A step has `activeIndex`,
`secondsLeft`, `running`, `endsAt`, and `alarm`, plus `endedAt` when it was set, and `tasks`, `totalMode`, and
`totalMinutes` when the change edited the schedule. Past 64 KB as JSON, the oldest steps go first. A step is read as
carefully as the rest of a file.

An older release ignores `undo`, `endedAt`, and `startedOn`, and drops them when it saves. It leaves the config alone.
At time's up it shows its own alarm. It shows an activity with added minutes as paused until that device updates.

A Task Timer activity from a picture card (`widgets/cards.js`) also saves `card`, the card's key, such as `{ emoji: '🧹',
name: '🧹 Clean up', minutes: 5, color: '#4f8ef7', card: 'clean-up' }`. Its window shows the card's name in its own
language, and Board history uses the English name. The name is saved in English, so an older release shows 🧹 Clean up
and drops `card` when it saves. A name the teacher types over it drops `card`. A key no release knows is dropped too, and
the activity shows its saved name.

To Do (`todo`, from 2026.12.01-45) saves `{ title, items }`. An item is `{ id, name, emoji, done }`, in the list's order,
up to 60. `id` is the item's own, up to 24 letters, digits, `-`, or `_`, so a check made on one device lands on the same
item on another. `name` is as typed, up to 120 characters, and `""` when empty. `emoji` is any pick the Symbol Picker
gives, and `""` for none. `done` is `true` when checked. `title` is the title row's words, `""` for none. A new window
starts empty and saves nothing until the teacher adds an item. A list saved in 2026.12.01-45 can hold its three samples,
with the ids `s-unpack`, `s-morning`, and `s-cleanUp`. Its config is `{ title, numbers, emoji }`. `title` is the Title row, off unless it's saved `true`. `numbers` is the
Numbers row, from 2026.12.08-1, off unless it's saved `true`. The numbers come from the list's order and aren't saved.
An older release ignores `numbers`. `emoji` is Emoji symbols, on unless it's saved `false`. Off hides the emoji and keeps them in the content. Any other key is ignored, such
as `checked`, `box`, or `cheer` from the mockup. When two devices change the same list at once, Board Sync keeps the
later change (`clash: 'later'`), and Board history keeps the other. Board history lists the items' names, or the title
when no item has one.

From 2026.12.24-1, To Do's config also has `follow: true` while *Follow Task Timer* is on. It's off unless it's saved
`true`. The items are then the Task Timer's activities, each picture card's name in the window's language. Their ids come
from their places, `t0`, `t1`, and so on, so two devices save the same list. The content also has `ended`, how many
activities had ended when the list was last set. A reload or another tab then keeps a box checked by hand. A list without
`ended` is the teacher's own, and no schedule replaces it. Turning *Follow Task Timer* off changes only the config, and
the next change to the list drops `ended`. An older release ignores `follow` and `ended`, and shows an ordinary list. A
template keeps `follow` and leaves out the items, as always.

The Player (`youtube-player`) saves a video or a Google Slides deck: `{ source, videoId, hash?, resourceKey?,
published?, kind?, videoUrl, start?, slide?, history }`. `source` is `"youtube"`, `"drive"`, `"vimeo"`, `"slides"`, or
`"forms"`. Content with no `source` is YouTube's. `videoId` is the video's or the deck's id. `hash` is an unlisted Vimeo
video's key, and `resourceKey` the key an older Drive file needs. A video may have `start`, in seconds. A deck has
`published: true` when it's published to the web, and `slide`, its start slide, such as `"id.p3"`. `videoUrl` is the
link as pasted. `{ videoId: null, videoUrl: "", history }` is none. `history` is the last 5 videos and decks shown,
newest first, each with the same fields and a `title` when YouTube or Vimeo gave one. It never lists a picture or a
video file. Its config is `{ lock16x9, toolbar, advance, loop, seconds, fit, loopVideo, toolbarChosen, captions }`, for
decks: `true`, `true`, `false`, `false`, and `5` at first. `seconds` is 3, 5, 10, or 15. `toolbarChosen` is `true` once
a teacher turns *Show slide toolbar* off or on in 2026.12.01-37 or later. Without it, `toolbar` reads as `true`, since
an older config may hold `false` only as the old default. Once this release saves it, `toolbar` is what shows, so an
older release shows the same toolbar, with black bars beside the slide. An older release that changes a deck's settings
drops `toolbarChosen`, so this release shows the toolbar again. `loopVideo` is a video file's *Loop video*, saved once
chosen. `captions` is *Show captions* for a YouTube or Vimeo video: `false` for off, and on when it's `true` or missing.
A new Player starts with the `captions` of the Player on its page whose config changed last, among those that saved
one. An older release drops `captions` when it saves the config, so captions come back on. An older release reads a
deck as no video. It shows the empty box, and its History leaves decks out.

A Player showing a picture saves `{ videoId: null, videoUrl: "", picture: { src, w, h, name, bytes }, history }`.
`picture` is what the Picture widget saved, before the Player took its work in 2026.12.01-12. `src` is a PNG, JPEG,
GIF, WebP, or AVIF `data:` URL, its type checked by its bytes. `w` and `h` are its size in pixels, `name` the file's
name, `""` when pasted, and `bytes` its size. Its config's `fit` is `"whole"`, the default, or `"fill"`. In a Board
Sync device file or a Board history copy in the folder, a `src` of 32,768 characters or more is `{ "b21photo": … }`,
naming its picture in `Photos/`. A smaller one stays in the file. See "The .21board file".

A Player showing a video file saves `{ videoId: null, videoUrl: "", file: { name, size, w, h }, history }`. `name` is
the file's name, `size` its size in bytes, and `w` and `h` its shape in pixels. That's all. The file is never copied or
stored, and the window's content never holds it or its handle. The Player lists the video files opened on a device in
its own IndexedDB database there, `21Board files`, store `handles`, keyed by the file's name and size. On Chromebooks,
Chrome, and Edge, when `navigator.storage.persisted()` is true, as it is for an installed 21Board, the value is the
file's handle. Elsewhere it is `true`, so the window knows the file was opened here. Incognito and Guest mode never keep
a handle, because Chrome there can't read one back. Board Sync, exports, and Board history carry only `file`, so on
another device the window asks for the file. An older release reads it as no video.

A Player showing a Google file saves it as a Drive link: `source: "drive"` with `kind` `"doc"`, `"sheet"`, or
`"drawing"`. A published one has `published: true` and its published id. A Google Form is `source: "forms"`, always
published. A Drive link with no `kind` is any file Drive can preview. Its config's `textSize` is 100, 150, or 200,
saved once chosen. An older release shows a Doc, Sheet, or Drawing in Drive's preview, and a Form as no video.

A Player showing a PDF saves `{ videoId: null, videoUrl: "", pdf: { src, name, bytes, pages, w, h }, history }`. `src`
is a `data:application/pdf;base64,` URL of 10 MB at most, `name` the file's name, `bytes` its size, `pages` its page
count, and `w` and `h` its first page's size in points. Its config adds `page`, `pageFit` (`"whole"`, the default, or
`"width"`), and `pageBar`, each saved once changed. In Board Sync and Board history, a PDF goes through `Photos/` as a
picture does, as `<fingerprint>.pdf`. An older release reads it as no video.

A PDF over 10 MB has no `src`: `pdf: { name, bytes, pages, w, h }`. No `src` means the PDF is on this device only. It
opens like a video file, from where it is, found by its `fileKey` (name and size) in the `21Board files` database,
and the window asks for it where that has nothing. Its `name` is never empty and `bytes` is over 10,485,760. Nothing
of it goes to `Photos/`, an export, Board history, or another device, beyond these fields. Another device shows its
name and asks for the file.

A Picture window (`image`) saved `{ src, w, h, name, bytes }`, or `{ src: null }` for no picture, with the config
`{ fit }`.

**Older devices.** A device on a release before 2026.12.01-12 reads a Player showing a picture as no video. It shows
the empty link box and keeps the picture as it came, unless the teacher shows a video there. Its own device file then
holds the picture's name in `Photos/` without its fingerprint, so the other devices skip that window in its file, and a
move made there doesn't reach them. Its tidy of `Photos/` doesn't see that name, so it may delete the picture a week
on. A device on this release that names it puts it back at its next daily look, and the others wait for it meanwhile.
This stops once that device updates.

The Calculator (`calculator`) saves its engine's `serialize()`: `{ v: 2, expr, mode, pct?, closed?, frac?, history }`.
`expr` is the problem on the canvas, as its keys were pressed. `mode` is `"edit"`, `"done"`, or `"error"`, `pct` the
percent rule it was worked out with, `closed` the number of `)` and box ends that = added, and `frac: true` that ⇄
shows its answer in the other form. `history` is the last 20 problems worked out, `{ expr, pct }`, newest first. After
an =, the first is the one on the canvas. In `expr`, a number is `{ n: "12.5" }`, with `neg: true` after ±, and an
answer used again is `{ ans: "7/2" }`, with `rem: true` when it was shown with a remainder. With remainders shows
that box as a fraction, such as 17/5. Everything else is a string: `"+" "-" "*" "/" "(" ")" "neg" "%" "%of" "pi"`, and
the boxes `"^" "sqrt" "root" "frac" "sep" "end"`. Answers aren't saved. They're worked out again on load, and anything
that doesn't check out is left out. Its config is every menu setting and which panels show: `{ canvas, history, steps,
words, advanced, hide, answers: "decimal" | "fraction" | "remainder", fractions, test, percent: "of" | "apple", swap }`.
`fractions` is `answers === "fraction"`, for releases before 2026.11.23-1, which read only `fractions`. A config with no
`answers` reads `fractions: true` as `"fraction"`. `test` is saved as `false`. A `true` from an older release
reads as `false`.

Zones (`zones-check-in`) saves `{ day, counts: { blue, green, yellow, red }, undo }`. `day` is the date of
the last change, `YYYY-MM-DD`. `undo` is up to 20 earlier counts, each `[blue, green, yellow, red]`. Its config is
`{ classSize, showCounts, daily, sound }`. `sound` is on unless it's `false`.

This or That (`this-or-that`) saves `{ a, b, setup, undo }`. `a` and `b` are each card's votes, whole numbers from 0 to
9999. `setup` is the question, words, and emoji they were cast for, `{ idea, question, a, b }`, as below. Saved with
the votes, it keeps Board Sync from showing one device's votes under another's words. A change on both devices is one
clash, and each window Board Sync keeps has its own words and votes. A visit to Edit that only picks colors is a change
too, since Undo keeps it. Content saved without `setup` shows the config's. `undo` is up to 20 earlier steps, oldest
first: `{ a, b }` for a vote or Start over, and `{ a, b, setup, pair }` for a whole visit to Edit. `pair` is the colors
Edit opened with. Steps from 2026.12.08-6 have none. A step with no known `pair` leaves the colors alone. Its config is
`{ idea, question, a, b, pair, paused, showVotes, showPercent, sound }`.
`idea`, `question`, `a`, and `b` are a copy of the setup. A window shows them until its content has a setup. A template
keeps `idea` and leaves out `question`, `a`, and `b`, with their images, so its window opens on the ready-made pair. A
template from before 2026.12.25-6 has all four. Whenever the copy differs from the content's, the window saves it again
at its next change. `idea` is the key of the ready-made pair the words come from, such as `pets` or `truefalse`.
`question` is `null` for the idea's question in the window's language, `""` for none, or the question as typed, 120
characters at most. `a` and `b` are each card's `{ word, emoji, picked }`. `word` is `null` for the idea's word, `""`
for none, which shows This or That, or the word as typed, 40 characters at most. `emoji` is `null` for the idea's.
`picked: true` means the teacher chose the emoji, so a typed word no longer suggests one. `pair` is `"bo"`, `"pg"`,
`"pt"`, or `"rb"`, for Blue and orange, Purple and green, Pink and teal, and Red and blue. `showVotes` and `sound` are
on unless they're `false`. `paused` and `showPercent` are on only when `true`. Anything else reads as the first idea,
the first pair, and 0 votes.

Carrots (`carrots`) saves `{ runs, keep }`. `runs` has a run for every mode used in the window, by the mode's key:
`{ "volcano": { count, round, seed } }`. (2026.12.26-2 kept only those of the modes in Recent.) `count` is the steps so
far, 0 to 1000. `round` is how many times the class has started again at the goal. `seed`, a whole number from 1 to
2147483646, is what the round's pictures are drawn from, so every device draws the same ones. A mode with no run starts
at 0. `keep` is what a mode keeps between rounds,
by its key. Egg hatch keeps `{ shelf, name, run }`: the last 40 pets, each `{ kind, name }`, and the name of the one that's
out, with a number that names the round. The name of another round's pet reads as none. Names are as typed, 14 characters
at most. Fancy potato keeps `{ hall }`: the last 40 portraits, each `{ n, r }`, how many
fancy things that potato wore, 3 to 20, and its number, from 0. Skyline keeps `{ active, floors, stars }`: which tower the
crane is on, from 0, and each tower's floors and gold stars, for 8 towers at most. The active tower's floors are the run's
`count`. Class vs. me keeps `{ run, mine }`: the teacher's points in this round, for each the class's steps when it was
scored, and a number that names the round. Points of another round read as none. Garden keeps `{ sill }`: the last 12
flowers, such as `"poppy"`, oldest first. Fog of war keeps `{ run, cleared }`: the squares with no fog, by number from
0, in the order the class cleared them, and the number that names the round, as Class vs. me's does. Carrot patch keeps
`{ sill }`: the last 12 carrots, each with its finish line, `{ key }` for a ready-made one or `{ words }` for the
teacher's. Bubble wrap keeps `{ run, seq }` when the teacher taps the bubbles: the ones popped in this round, in order,
by their number from 0, and a number that names the round.

Its config is `{ mode, modes, words, sound, recent }`. `mode` is the key of the mode that plays, from
`widgets/carrots/list.js`, such as `"egg-hatch"`. With none, or one this release doesn't have, the window has no mode.
`modes` has the settings of every mode used in the window, by its key: `{ "volcano": { goal, reward, opts } }`. `goal` is in
the mode's range there. `reward` is what the finish line says: a ready-made one's key, such as `"youDidIt"`, or `"own"` for
the teacher's words. `opts` is the mode's choices, by their keys. `words` holds everything the teacher typed, by mode:
`{ "volcano": { "reward": "Pajama day" } }`. That's the finish line, 60 characters at most, and any of the mode's options
that take words. `sound` is `"on"`, `"quiet"`, or `"off"`, and on when it's missing. `recent` is the keys of the last 5 modes
started, newest first. A template leaves out `words`. Anything a mode doesn't know reads as its first choice.

Chance (`dice`) was Dice until 2026.12.12-5, and keeps its id. Its config is `{ mode, count, showTotal, coinCount,
d20Count, showCounts, sound }`. `mode` is `"dice"`, `"coin"`, or `"d20"`, and a missing or unknown one is Dice. `count`
is 1 to 6 dice, 2 when missing. `coinCount` and `d20Count` are 1 to 3, 1 when missing. `showTotal`, `showCounts`, and
`sound` are on unless they're `false`. It saves `{ values, coins, heads, tails, d20, throwId }`. `values` is the dice
faces, each 1 to 6, up to 6. `coins` is the last flip, up to 3, each `"heads"` or `"tails"`. `heads` and `tails` count
every coin since Start over, 0 to 999,999. `d20` is the D20 faces, each 1 to 20, up to 3. A `coins` or `d20` list with
any bad entry reads as no last result, and it shows only while its length matches the number of coins or D20s. Each
mode keeps its own last result. A throw saves all of it with a new `throwId`: the time in ms in base 36, a dash, a
random part, a dash, and the mode, such as `mj4k2x1a-q8z3-coin`, up to 40 letters, digits, and dashes. A new number of
dice, coins, or D20s saves that mode's result empty, and Start over saves the counts at 0 and `coins` empty, each with
the same `throwId`. An old Dice window, with `{ values }` and `{ count, showTotal }` or nothing, opens as Dice with its
dice, count, and total, and nothing is saved on open.

Another copy throws only for a fresh `throwId`: one it hasn't seen since it opened, naming the mode it shows, from the
last 10 s. It lands on the same result in silence, so only the copy that threw plays the coin's sound. Anything else
redraws at once with no throw: Start over, a mode change, Go back, Undo, an import, a late sync, and a roll from an
older release. A release before 2026.12.12-5 reads only `count`, `showTotal`, and `values`, and shows the window as
Dice. A roll there saves only `values`, and a change to its menu saves only `count` and `showTotal`, which turns the
window back into Dice everywhere. Board history keeps the version before.

The Timer (`timer`) saves `{ duration, remaining, endsAt, endedAt, startedOn, undo }`, in ms. `endsAt` is when it ends while
running, else `null`. `endedAt` is when its time ran out, at time's up. `startedOn` is the device where Start was tapped,
its Board Sync key, while it runs or shows Time's up with Board Sync on. A time's up from before today, by `endedAt` or an `endsAt` that
has passed, opens ready at its full time, and the board's `timers` leave it out. `undo` is there while Undo has
something to take back: up to 20 earlier states, oldest first, each `{ duration, remaining, endsAt, endedAt, startedOn,
then }` and never with `undo` inside. A step's `remaining` is its time left when the change was made, also while it ran.
`then` is `{ left, run, at }`, the time left just after the change, whether it ran then, and when. Undo puts back the
step's time left less the time that ran since, so time that has passed never comes back. After a Reset that stopped it,
all the time since `at` has passed. Each step is checked when read, and one
that doesn't fit is dropped. An older release ignores `endedAt`, `startedOn`, and `undo` and drops them when it saves.
Its config is `{ sound, warn, warnSound, endTime, ring }`. `warn` is how many minutes before
the end it turns amber. It's `0` for Off, `1`, `2`, `5`, or `10`, and a missing or unknown one reads as `1`. `warnSound` is
`true` for a soft tone as the warning starts, and off when missing. `endTime` is `true` while End time is on, and off
when missing. `ring` is how long the sound rings at time's up, *Rings for*: `0` for once, `10`, or `30` seconds. Missing
or anything else reads as `10`. An older release keeps it and rings for 30 seconds. Whether it is amber is never saved.
A new Timer starts with the `sound`, `warn`, `warnSound`, and `ring` of the Timer on its page whose config changed last.

The Stopwatch (`stopwatch`) saves `{ v, startedAt, banked, laps, undo, records, earlier, beat, race }`, with times in
ms. `v` is `1`. `startedAt` is when the run last started while it runs, else `null`. `banked` is the time before that.
`laps` is each lap's total time, oldest first, up to 999. `undo` is what Reset cleared, `{ banked, laps, at, beat,
race }`, kept until the next Start. `records` holds the class's record for each best time, `{ short, long }`, from 1
second to 99:59:59.99, or `null`. `earlier` holds, for each best time, the records that a new record or Clear record
replaced, newest first, up to 50. Bring back takes the first and puts the record it replaces at the end, so every
record comes round again. `race` is the best time this run races, `"short"` or `"long"`, set at Start with Beat the
record on. Turning Beat the record off mid-run makes it `null`, so that run never sets a record. `beat` is set while
the stopped run is the record it just set. It's `{ mode, was, undo }`, the best time, the record it beat, and
`earlier` as it was, so Resume can put both back. Each value is checked when read, and one that doesn't fit is
dropped. Board Sync keeps the later change, as for the Timer. Its config is `{ hundredths, laps, list, hide, record,
goal }`. `goal` is `"short"` or `"long"`, and the rest are `true` or `false`. A bad one takes its default, which is
Hundredths and Laps on, the rest off, and Shortest. Records are content, so a template never carries them.

The Traffic Light (`traffic-light`) saves `{ active: "red" | "yellow" | "green" | null }`, the color the teacher
chose. Its config is `{ follow: true }` while Follow timers is on. While it follows timers, a time's up keeps it red for
30 seconds, by its `endedAt` in the board's `timers`. Then it follows the running or paused Timer with the least time
left. With none, it stays red. The color it follows is never saved. A color
tapped while following is kept as the window closes, with `over` naming the window and color it followed then, such as
`"timer:1 green"`. The window drops `over` when it starts again, and the tap shows until that color changes.

Mini Browser (`mini-browser`) saves `{ bookmarks, url, view }`. A bookmark is `{ id, url, name, emoji }`, up to 60 in the
tiles' order. `id` is up to 40 letters and digits, `name` up to 60 characters, and `emoji` is there only when the teacher
picked one. Without it, the tile shows the website's own icon. `url` is the website opened in the window, or `""`. Where a
link led is never saved. A bookmark whose link the window refuses stays in the list and opens nothing. A `url` it refuses
shows the start page. `view` is `null`, or a zoom or a crop:
`{ kind, pw, ph, x, y, w, h, was }`. `kind` is `"zoom"` or `"crop"`. `pw` and `ph` are the size the website is laid out
at, and `x`, `y`, `w`, and `h` the part that shows, all in the website's own pixels, so it's the same in a window of any
size. `was` comes with a crop: the window's content size before it, `{ w, h }`. One that filled the board has `full: true`
too, and its `w` and `h` are its size zoomed back out. Its config is `{ bar: false }` while Show toolbar is off. When two
devices change it at once, Board Sync keeps the later change (`clash: 'later'`), and Board history keeps the other. The
other's bookmarks join the end of the later list, up to 60. Board history lists the open website's name, or the bookmarks'.

The Noise Meter (`noise-meter`) saves no content. Its config is `{ look, goal, quiet, sound }`. `look` is `"level"`,
`"face"`, or `"dial"`. `goal` is a voice level, `"silent"`, `"whisper"`, `"partner"`, or `"group"`, or a goal of the
teacher's own as a number of dB above the room's quiet, from `3` to `28`. `quiet` is the room's quiet from *Set to
room…*, in dBFS from `-95` to `0`, and is left out until it's set. `sound` is `"chime"`, `"gentle"`, or `"off"`. Each
key is checked when read. A bad one takes its default, which is Level, Whisper, no quiet, and No sound. Before
2026.12.29-4 the quiet was `floor`, measured without the voice filter. It's ignored, and gone once the config is next
saved. The level, the quiet it learns by itself, and everything heard are never saved, synced, in Board history, or in
a `.21board` file.

The Clock (`clock`) saves `{ set, markAt }`, the lesson. `set` is `null` when not setting the time, `{ at: null }`
while setting it but following the real time after *Now*, and `{ at }` for a set time, in minutes since midnight from
`0` to `1439`. A mark tapped on a set time is kept with it as `{ at, mark }`, in minutes since midnight too. *Now* and
unchecking *Choose the time* drop it. `markAt` is the teacher's mark on the real time from *Follow timers*, a
wall-clock time in ms, or `null`. A bad value reads as `null`. Board Sync keeps the later change, as for the Timer. Its
config is every menu setting: `{ analog, digital, dateView, face, led, seconds, hour24, words, upright, iv, hourOnly,
mark, quiz, snap5, setClock, level, sound }`. `analog`, `digital`, and `dateView` are the three views under Style, in any
mix. `face` is `"simple"`, `"old"`, or `"teaching"`. `mark` is *Follow timers*, `quiz` is *Read the clock*, and
`setClock` is *Set the clock*. `quiz` and `setClock` are never both on. A config with both keeps `quiz`. `level` is
Set the clock's Level: `"hours"`, `"half"`, `"quarter"`, `"five"`, or `"any"`. `sound` is its chime. The rest are
`true` or `false`. Each key is checked when read. A bad one takes its default, which is Analog, the Simple face,
Hours, Sound on, and everything else off. With no view on, Analog shows.

For an older 21Board the config also keeps `dateOnly`, `date`, and `style`. `dateOnly` is `true` for the date alone.
`date` is `true` for the date with Digital. `style` is `"date"` for the date alone, `"digital"` when digital shows, and
`"analog"` otherwise. An older 21Board shows Digital and the date as Digital with Show date, the date alone as Date
only, and Analog and the date as Analog. A config without `dateView` is from before 2026.11.24-6. Its `dateOnly` is the
date alone, and its `date` adds the date only where Digital shows. A config from before 2026.11.21-4 is
`{ style, hour24, seconds, date }`. There `"date"` is the date alone, and `"digital"` with `date` is Digital and the
date. Whether *Read the clock* shows ? is never saved, nor *Set the clock*'s time to match, its hands, or a match.

The Calendar (`calendar`) saves `{ v: 1, marks, imports }`, the teacher's work. A mark is `{ id, d, to?, kind, label? }`:
`d` is its day, `to` the last day of a run of 2 to 31 days (never on a birthday), and `kind` is `"trip"`, `"test"`,
`"birthday"`, `"noschool"`, or `"event"`. `label` is what the teacher typed, up to 40 characters. With no label, the
window shows the kind's own word in its language, so an unnamed mark is never saved as "Field trip". A birthday comes
back every year, and February 29 shows on February 28 in other years. `id` is `"m"` and 7 random letters or digits. A
bad or duplicate id reads as one made from the mark and its place, the same on every device. An import is
`{ id, src, url?, name, events }`. A file or pasted text takes the one `"file"` slot (`src` `"file"` or `"paste"`), so a
second one replaces it. A link (`src` `"link"`) has its `https:` address in `url`, and its id is `"l"` and 8 hex digits
of the address's FNV-1a hash, so every device names it the same. A Google Calendar link is always saved as the
calendar's public address, whichever form was pasted. A secret Google address is never saved. `name` is the calendar's
own, else the file's name, else the link's site. Each event is `{ d, to?, t?, label }`: the local day, the last day of an
event on more than one, a timed event's local start `"HH:MM"`, and its title. A timed event has a last day only when it
lasts 24 hours or more. A private event's title is never saved: its `label` is `""`, and the window says *Event*. Events are sorted by day, time, and title,
each exact duplicate once, so the same feed always saves the same value. A window holds 500 marks and 1,000 imported
dates at most. An import gets what the others leave when it's written, and never takes dates from another. No fetch
time, status, or error is saved. Its config is `{ v: 2, view, weekdays, ccsd, countTo, countAll, dayOfSchool, dim,
firstDay, lastDay, background, colors }`. `view` is `"day"`, `"week"`, `"month"`, `"year"`, or `"written"`. `countTo` is
`null` (Off), `{ ccsd, d }`, `{ mark, d }`, `{ last: true }`, or `{ day }`. Only the date of a chosen day is saved,
since templates keep config. `firstDay` and `lastDay` are the teacher's own, or `null` for CCSD21's. `background` is
`"colors"` (Month colors) or `"off"`. `colors` is `null` while each month has its own color, else twelve color ids,
January's first. The ids, each month's own in order, are `"ice"`, `"valentine"`, `"clover"`, `"rain"`, `"lilac"`,
`"sunshine"`, `"ocean"`, `"lime"`, `"apple"`, `"pumpkin"`, `"cranberry"`, and `"pine"`. An unknown id reads as its
month's own. A Calendar with no config and no marks or imports saved, such as a new one, saves `background: "colors"` as
it opens. Any other with no `background` reads as `"off"`. The defaults are the Month, CCSD21 dates on, Dim previous
days on, Count school days only, and the rest off. Each key is checked when read. A bad one takes its default. A config
with no `v` is from before 2026.11.30-3: its `weekStart` is ignored and never written again, and it reads as the
defaults. CCSD21's dates come from `widgets/ccsd21.js` and are never saved, and neither is the Google Calendar
key. An older 21Board shows the plain month with Sunday first, and leaves the marks and imports as they are. A setting
changed there drops `background` and `colors`, so the Calendar reads as Off.

The Picker (`name-picker`) was called Name Picker until December 2026. Nothing it saves changed. It saves
`{ names, left, picked, pickId, current, versusLook, groups, groupId, bracket, bracketId, absent }`. `names` is the list, once
for each student. `left` is who is still to go in a round of No repeats, or `null` for everyone. `picked` is the last
pick, 1 to 6 names, and `pickId` changes with every pick. `current` is `picked[0]`, for releases before several winners.
`versusLook` is the look of a Versus pick: `"lightning"`, `"forged"`, `"crest"`, `"comic"`, `"flame"`, or `null` for
other picks. An unknown look gets one at random. `groups` is each group's names in deal order, 11 groups at most.
`groupId` changes with every draw. It ends with the Groups number and how many groups that made, side by side, such as
`-43` for Groups 4 with 3 names, or `-1110` for Groups 11 with 10 names. Names in `left`, `picked`, and `groups` that
aren't in `names` are dropped when read, and a name in no group joins the smallest group, unless it's absent today. `bracket` is the bracket on
the stage, or `null`: `{ seeds, picks, swaps, before }`.
`seeds` is its 2 to 64 names, seed 1 first, as they were drawn. Editing `names` doesn't change them. `picks` is each tap
in order, as the number of the spot whose name moved on. Spot 1 is the champion's, and spots `2k` and `2k + 1` play for
spot `k`. The first round is spots `P` to `2P - 1`, `P` being the number of seeds rounded up to a power of 2. They hold
the seeds in standard order, such as `[1, 4, 2, 3]` for 4. Seed `s` meets seed `P + 1 - s`, and the top seeds meet last.
Seeds above the number of names are byes. A student who meets a bye in spots `2k` and `2k + 1` starts in spot `k`, and
those two stay empty. `before` is the bracket the last Shuffle again replaced, as `{ seeds, picks, swaps, id }`, or
`null`. Its `id` is that bracket's `bracketId`, and Undo brings both back. `swaps` (from 2026.12.17-1) is each swap made
before the first match, oldest first, as the two places in `seeds` that traded names, counted from 0, such as
`[[0, 5]]`. `seeds` already has the swapped order. Undo uses `swaps` to take them back, newest first, after the taps.
It's left out when there are none, and `before` keeps its own the same way. When read, a pair that isn't two different
places in `seeds` is dropped, and only the newest 200 are kept. An older 21Board shows the swapped bracket, and drops
`swaps` the next time it saves the window. `bracketId` changes with every draw, and is kept only
with a bracket. When read, seeds that aren't text or are blank are dropped, and the rest are trimmed. A bracket with
more than 64 seeds, or fewer than 2 left, is dropped. Its taps stop at the first one that can't be made. `before` is
read the same way, with no `before` of its own. `absent` is who's out today, from Absent…: `{ day, names }`. `day` is
the date the marks were made, on this device, such as `"2026-12-11"`. `names` lists each absent student once, as `left`
does, so two absent Emmas are `["Emma", "Emma"]`. Nobody absent is `{ day: null, names: [] }`. When read, a `day` that
isn't today on this device reads as nobody absent, so the next save writes it empty. Names that aren't in `names` are
dropped one for one, and anything else malformed reads as nobody absent. Like the names, it's content: kept with Board
Sync, in every window of a pin, in exports, and in Board history, never in a template. An older 21Board drops `absent`
when it saves the window. Its config is `{ noRepeats, style, winners, groups, quick, sound }`.
`style` is `"name"`, `"wheel"`, `"spotlight"`, `"lotto"`, `"versus"`, `"groups"`, or `"bracket"`. `winners` is 1 to 6
and `groups` is 2 to 11. A bad one takes its default, 1 or 4. `sound` is on unless it's `false`. An older 21Board
shows 7 or more groups as 6, and Groups 7 to 11 as 4. A change there saves them that way.

Weather (`weather`) saves `{ saved: { at, place, days, wear } }`, the last forecast it showed, for offline. `at` is when
that last changed, in ms. `place` is its place's GeoNames `id`. `days` is the 7 days as drawn, each `{ date, code,
low, high, rain }`, in °F and unrounded. `wear` is What to wear for today and the next school day, by date: `{ label,
advice, items, feels8, high, at }`, or `{ label, none: true }` past the forecast. `saved.from` is `"nws"` when the
National Weather Service's forecast was the backup. It saves only when the window would look different, in whole
degrees and tens of percent, so a few times a day at most. A save for another place is ignored. The weather right now,
the hourly forecast, wind, air quality, and watches and warnings are never saved. Board Sync keeps the later change, as
for the Timer. Its config is every menu setting and the place: `{ place: { id, name, region, country, lat, lon, tz },
units, hide, simple, still, date }`. `units` is `"f"` or `"c"`. `hide` lists the parts the Show list hides, any of
`"hourly"`, `"days"`, `"wear"`, `"sun"`, `"moon"`, `"wind"`, `"air"`, and `"watches"`. `still` is No motion. `date` is
`"YYYY-MM-DD"` while On a date is open, else `null`. Each key is checked when read. A bad one takes its default:
Wheeling, °F, nothing hidden, and the rest off.

The district apps (`external` in the registry: `21sketch` and `21doccam`) never have these: they keep
their own work in their own site's storage on the device. Their windows have an `inst` record like any other,
and exports and Board history carry that (with `data` and `config` null), never an address.

A window of a widget whose work another took becomes that widget's window: a 21Timer window (`21timer`) a Timer, from
2026.12.01-3, and a Picture window (`image`) a Player, from 2026.12.01-12. That happens as 21Board starts, in the tab
that tidies window numbers, and when a file, a template, or a Board history version is read. The new window takes its
place on its page, with the same `rect`, `open`, `z`, `maximized`, and `createdAt`, and the lowest number free there
for its widget. Its `wid` swaps the old widget's id for the new one's at the start and adds `.` and the old id at the
end, so `21timer@1794460416170` becomes `timer@1794460416170.21timer`, and `image@1794460416170` becomes
`youtube-player@1794460416170.image`. One with no `wid` reads as `<old id>@<createdAt>` first. Every device makes the
same `wid`, so two devices make one window. Where the page has that `wid` already, the old window just goes. If its
picture or `fit` changed later than that Player's, the Player takes them first and keeps its `history`. Its records
go, and Board Sync shares both changes. One that Board Sync brings later, from a device on an older release, waits for
the next start. Until then it's kept but not shown, like any window whose widget isn't installed.

A Timer made this way has the default widget language and no content. A Player keeps the Picture window's language,
copy label, and pin, its picture as `picture`, `{ videoId: null, videoUrl: "", picture, history: [] }`, and its `fit`
as `{ fit }`. Both keep the time they were chosen, so a later change on another device still wins. A window with no
picture has no content, and a template's has none either. A Picture pin becomes a Player
pin the same way, with the same name and the new `wid`, and the windows that show it show the new pin.

---

### `pin:…`, `pdata:…`, and `pconf:…`

A pin is a named window kept on no page, shown at the top of the Widget Picker. `<n>` is its own number among pins of
that widget. Every window that shows it (`inst.pin`, on any page) shows its content and config.

```js
// pin:name-picker:1
{ widgetId: "name-picker", n: 1, wid: "name-picker@1794460416170", name: "Period 3",   // 1 to 40 characters
  rect: { x: 0, y: 0, w: 460, h: 420 },     // its last size, at Size 100%; a new window of it opens at this size
  open: false, z: 0, maximized: false, createdAt: 1794460416170,
  copyOf: { … },                            // optional: a pin Board Sync kept from a clash (as on a window)
  language: "es" }                          // optional
```

`pdata:` and `pconf:` hold what a window's `data:` and `conf:` would. No record means none. Pin… makes the three in one
batch with the window's `inst` (now with `pin`) and deletes the window's own `data:` and `conf:`. Unpin from a window
gives that window the pin's content and deletes the pin. If that window has content of its own and Board history can't
keep it, nothing changes. Rename writes `name` and drops `copyOf`. Typing in a copy pin's window drops `copyOf` too.
There is no limit on pins.

#### The teacher's own images

An image a teacher adds in the Symbol Picker (from 2026.12.25-2) is a pin of a widget no one has, `my-image`:

```js
// pin:my-image:126778369
{ widgetId: "my-image", n: 126778369, wid: "my-image@078e7b016699294cb70daee5", name: "Mr. Goat", rect: { … }, open: false, createdAt: 1794460416170 }
// pdata:my-image:126778369
{ src: "data:image/webp;base64,…" }          // 512 × 512 at most
```

The digits in its `wid` are the first 24 hex digits of the SHA-256 of its bytes, so two devices that add the same image
have one. `name` is what the teacher called it, or 🖼️ for none. `createdAt` puts the newest first. `n` comes from the
digits too. The content never changes, so two devices never clash over it, and the later name wins. A pick of it is
`img:` and those digits.

It merges, comes back, and is collected as any pin, and a full backup has it. It is never shown as one: not in the
Widget Picker, *Pinned*, *Recently unpinned*, or a message. A change to one saves no Board history version, except that
"Before erasing everything" keeps them all. A device on 2026.12.25-1 or earlier shows **Update 21Board** and merges
nothing from a folder with one, see `sync.v`.

**`b21pics`.** A window's content, or its config, that holds a pick of an image anywhere also has the image itself, in a
top-level field the SDK adds: `b21pics: { "078e7b016699294cb70daee5": "data:image/webp;base64,…" }`, each once, in the
order of their digits. The SDK takes it off again before the widget sees the content. So a window keeps its images after
one is deleted from Mine, and wherever its content goes. The schedule a To Do follows has it too. Board history keeps
each image once, whatever its size, and leaves `b21pics` out when it measures how much a window holds. When Board Sync
joins a Mini Browser's bookmarks from two devices, their images come along.

**A device keeps the images it has** (from 2026.12.30-2). Through Chrome, a content comes without them. So a merge puts back
each image it names, from this device, before it writes it: from any window here, open or closed, on any page or in a pin,
then Mine, then Board history. Copies, joined bookmarks, and a page that comes back get theirs the same way. While Board
history can't be read, the merge waits, for two looks at most.

In a folder, a content can name an image it doesn't have too, from a device that got the board through Chrome. A device
that has the image puts it back as a change of its own, so every device gets it. Two contents in a folder that differ only
in their images are one content, and the one with more of them stays. So neither makes a copy.

A live device's images come too, through Live sync, for a content that has the same version on both (*Pictures*, above).

An older release that opens such content from a file shows an emoji, or the pick's letters and digits, in its place. It
drops `b21pics` when that window is changed there. In This or That, Task Timer, and First/Then's My cards it drops the
pick too. A tab still on 2026.12.25-1 beside one on this release does the same. A First/Then photo it drops stays in
Mine. A window that kept the pick shows the image again on this release, while it's still in Mine. Deleting it from Mine
saves it with each such window first, on every page.

### `unpinned:<wid>:<at>` (this device only)

*Recently unpinned*: `{ wid, widgetId, name, rect, language?, copyOf?, createdAt, at, data?, conf? }`, the pin as it
was, with its content. Settings › Pinned lists an entry for 30 days, while no pin here with its `wid` holds the same
content, and *Bring back* makes the pin again. Older ones go when 21Board starts. Never synced and never exported. The
one exception is the Board history version "Before erasing everything", which keeps the listed entries.

## Board history

Earlier versions of each board, in their own IndexedDB database, `21Board-history` (version 1), never mixed
with the board's records and never exported. Three object stores:

| Store | Key | Value |
| --- | --- | --- |
| `meta` | `id` = `<b>:<at, 13 digits>:<tab id>` | what a version looks like (below), for lists, previews, and comparisons |
| `body` | `id` | `{ id, exp }`: a full export of the board (as in a `.21board` file) with `instances[].createdAt`, `snapshot: {at, kind, label, why}`, and `media: {ref, look}` instead of the photo |
| `photo` | `key` = `<addedAt>-<bytes>-<w>x<h>`, or `pic-<hash>-<length>` for a window's picture | each background photo once: `{ key, data, w, h, bytes, name, addedAt, thumb, lastUsed }`. Also each picture in a window's content once (below) |

```js
// meta
{ v: 1, id, b, at, kind: "auto" | "open" | "manual" | "before" | "restored",
  reason: null | "reset" | "delete" | "close-all" | "emptied" | "photo" | "import" | "add" | "load" | "restore" | "window" | "erase"
        | "merge" | "undo" | "join" | "take" | "pin",
  label, why: { code, values },                                                       // why: see "Labels" below
  sig, uid, name, bytes, photo: "<key>" | null | "gone", pics: ["pic-…"],             // only with pictures
  imgs: true,                                                                         // only when a window's settings carry images
  thumb: { bg, pattern, shape, vw, vh, wins: [[ikey, x, y, w, h], …] },              // open windows, back to front
  wins: { "<ikey>": [open, createdAt, dataHash, confHash, dataLength, excerpt, maximized, wid, [pinWid, pinName]] },   // the last for a pinned window
  beforeBig, keepUntil, manual, manualLabel, folder, tab,
  deletedAt }                                                                         // the page was deleted then (ms)
```

`excerpt` is a few words about the window's content, such as a Timer's `5 minutes`. A widget that isn't built in
shows its text. One that isn't installed has none. A Picture window waiting for the next start names its picture.

**Labels.** `why` is the version's line as a code and its values, such as
`{ code: "closePin", values: { name: "Spelling" } }` for "Before closing “Spelling”". Each value is a name as it read
when saved, or a list of device names, with `""` for a device with no name. Board history writes the line when shown,
in the board's language. `label` keeps the line as written when saved, 80 characters at most, for older 21Boards. A
version with no `why`, such as one saved before 2026.12.07-4, shows its `label`. So does a code this 21Board doesn't
know. A version the teacher saved has no `why`. Its name is in `label`, or in `manualLabel` when it was saved over a
matching version. The copy in the Google Drive folder carries `why` in `snapshot`.

**Codes.** Each code's line is the row `history.why.<code>` in board-words.js. `label` and each `excerpt` are saved in
English, even with the pseudo language on.

- `name`, a window's name: `reset`, `delete`, `emptied`, and `putBack`.
- `name`, a pin's name: `pin`, `closePin`, `resetPin`, `unpin`, `deleteCopy`, `emptiedPin`, and `putBackPin`.
- `file`, the file's name without `.21board`: `importFile` and `addFile`.
- `folder`, the folder's name: `join` and `switch`. Switching folders saves `switch`.
- `device`, the name of the device whose board it switched to: `switchFrom`.
- `names`, a list of device names: `merge` and `undoSync`.
- No values: `import`, `add`, `undoImport`, `undidImport`, `undoAdd`, `undidAdd`, `photoChange`, `photoRemove`,
  `closeAll`, `empty`, `erase`, `undoErase`, `undidErase`, `emptiedWindow`, `undo`, `undid`, `undoBack`, `undidBack`,
  `back`, and `wentBack`.

Two entries are the same window when both have a `wid` and they're equal. When either has none (a version from before
2026.11.29-5), their keys and `createdAt` must both be equal. So a window whose number moved keeps its history, and a
new window that took its old number never shows it. A pinned window's history is its pin's: every version in which a
window showed that pin.

**Pins in versions.** A version is a full export (see "The .21board file"): each pinned window holds its pin's content,
and `pinned` names its pins. A version saved before an action also holds every pin the action changes, with its
content: Reset, Close, Unpin, Delete this copy, Put back, Board Sync's Undo, going back, and Replace. Before such an
action, a pinned window with content of its own (an older release's) is written as a regular window with it, and its
pin goes in `pinned`. "Before erasing everything" holds every pin and each listed *Recently unpinned* entry, as an
entry with `unpinned: <at>`. Going back writes each entry back, unless it is 30 days old by then or its pin is here
with the same content.

Versions before Board Sync merges (`reason: "merge"`, "Before changes from the laptop") may be of a page that isn't
shown: `uid` and `name` are that page's. A risky merge (deleting or bringing back, emptying content, a clash, a photo
replaced) always saves one first; otherwise a page nothing was changed on here gets at most one an hour. "Before
undoing the changes from …" (`undo`) comes before the Undo of a merge. When a deleted page's records go, once its Undo is
over, its versions stay for 30 days, marked with `deletedAt`. Board history › *Deleted pages* lists them, and *Bring
back* adds the page again from its newest version, under its old `uid`. Then they go.

**Pictures in windows' content** are kept once, not in every version. A `data:` URL over 32 KB in a top-level field
of an instance's `data`, or one field down, such as a Player's `picture.src`, goes into `photo` as `{ key: "pic-<hash>-<length>", data, pic: true, bytes, lastUsed }`, and
the body holds `{ "b21pic": "<key>" }` in its place. `pics` lists the keys. Reading a version puts the pictures back.
A picture stays while any version names it. A version of a page with pictures costs what the page costs without
them, usually a few KB.

`sig` is the content fingerprint, so identical versions aren't saved twice. Window stacking order doesn't count, nor do
the theme, accent, and default widget language, which going back never changes. Versions saved by earlier releases
may also hold `letters`, the text style. Going back drops it. Versions saved before Board
Sync merged boards may have `reason: "load"` and `link: "sent" | "loaded"`; `link` is ignored now. While the board is
linked to a folder, versions saved when 21Board opens aren't copied to it unless saved by hand. They may hold only work
merged from other devices, which those devices copy themselves. Retention is in README, "Board history". Settings for
this device only: `historyEvery` (minutes, 0 = off; default 10) and `historyFolder` (default true).

**Folder copies:** `<shared folder>/Board history/<board name> <YYYY-MM-DD> <HH.MM>[ saved] (<device>) [<uid6>-<dev4>].21board`
(local time; `uid6` and `dev4` are the first characters of the board's uid and the device id). A valid `.21board` file:
the version's body plus `history: {at, kind, label, by, from}`, without theme, accent, default widget language, or
the photo. Its windows' pictures are named in `Photos/` (put there first), and it is then
`formatVersion: 2`. Each device thins only files with its own `dev4` (by name only); files ending in ` saved` are never
removed.

## Instances: numbering, closing, reopening

- Opening a widget when **no closed instance exists** creates the lowest unused number
  (`timer:1`, then `timer:2`, …).
- **Closing** a window only sets `open: false`. Its `data`/`conf` stay. Closing a pinned window removes it (`inst`,
  `data`, and `conf`). Its pin keeps everything. If it holds content of its own that Board history can't keep, it stays
  as a regular closed window instead.
- Opening the widget again reopens the **lowest-numbered closed instance**, restoring its position,
  size, and content. With `timer:1` and `timer:2` both closed: first open → `timer:1`,
  second → `timer:2`, third → new `timer:3`.
- **Reset…** (window menu) deletes that instance's `data` and `conf` and restores the default size.
- **Delete** (Settings → This page → Windows) removes the `inst`, `data`, and `conf` records.
- Records for a widget that isn't installed are kept (and exported) but not shown. The Old Timer (`timer-old`), Old
  Task Timer (`task-timer-old`), and Old First/Then (`first-then-board-old`) were removed in 2026.12.01-44. Their
  windows are kept the same way.
- **Pinned windows** take numbers from 1000: a tap on a pin opens a new window of it at the lowest free number from
  1000. A regular tile skips a closed window whose pin is here, and its new number is the lowest free below 1000. When
  21Board starts and its tab holds the Web Lock `21board-tab` alone, it moves pinned windows below 1000 up to 1000 and
  up, and a window numbered 1000 or more that shows no pin down below it. Each moved window keeps its records, under
  its new key, with a new `rev`. The start tells other tabs the old and new keys. Board Sync makes no version for it.
- A widget marked `single` in the registry, as the district apps and the Noise Meter are, has one window. Opening
  it while it is open, from a tile or a pin, brings that window forward instead of creating a second instance. *Add to this page* leaves out the
  file's instances of it when the page has one, open or closed. *Replace this page* with a file that has more
  than one shows them all.

---

## Keeping several open copies in sync

Several tabs or windows of 21Board can be open on one device. All show the same board.

1. Every change is written to IndexedDB first. Rapid changes are coalesced into one transaction,
   and each record's `rev` is read and incremented **inside** that transaction. A transaction that
   fails stays queued and is tried again (see "When storage fails" below).
2. When the transaction commits, the tab posts `{ tab, keys: [...] }` on the
   `BroadcastChannel("21board-sync")` (or, in older browsers, writes it to
   `localStorage["21board-sync"]` to fire a `storage` event, as 21Sketch does).
3. Other tabs re-read just those keys and apply any record whose `rev` is newer than the one they
   last saw. Windows move, open, or close; widgets get `data` / `config` events.
4. While someone is dragging or resizing, incoming changes are held and applied when the gesture
   ends, so a window never jumps out from under a finger.
5. When a tab becomes visible again (or is restored from the back/forward cache), it re-reads
   everything, in case it missed messages while frozen.
6. Import and Erase post `{ op: "reload" }` once their transaction is stored (a failed one changed
   nothing and posts nothing); other tabs rebuild from IndexedDB. With `replaced: true` (the board was
   replaced: Import ▸ Replace, going back) or `erased: true`, they first drop any change of their
   own that wasn't saved yet, so it can't land on the new board.
   Reset posts `{ op: "reset", board, ikey }`; other tabs reload that window. Reset of a pinned window posts
   `{ op: "reset", pin }`, and other tabs restart every window of that pin.
7. Windows of one pin: a save from one is posted to the others in the tab as `data`/`config` with `reason: "window"`.
   Every tab holds the Web Lock `21board-tab` in shared mode. A start moves window numbers only when it can take
   that lock alone (see Instances).

When two copies edit the *same* record at the *same* moment, the later write wins, and both copies
then show it. A tab that takes over another tab's newer record drops its own change to that record
if it was still waiting to be saved (see below), so the older change is never written over the newer.

**Board Sync's writes** (section 13d) are the exception: a record a merge wrote has `m: 1`, and a tab with a change
to that record still waiting neither drops it nor shows the merged record; the change is written, and the next look
at the board finds both and keeps both. Each record a tab writes also says what it was based on:

| Field | Meaning |
| --- | --- |
| `base` | the record's `rev` this tab knew when the change was queued (the earliest, when several coalesce). Missing: written around the queue (Import, a deleted page's purge), not tracked. Within 1.5 s of showing a merged write of a record it already had (timed on a clock that never goes back), a widget's save gets the revision before the merge; a tab that didn't show one (it had a change waiting) gives every save of that record that revision until it shows a merged write of it. Either way the save counts as made without the merge. A record made again after this tab saw it deleted (a Reset, then typing) is based on the revision deleted, not on "absent", which would look like a save made without a merge. A record a merge deleted is based on the revision before that too when it is made again: its Undo (`u`), and any change made more than 10 seconds after the merge (Board history's Put back, say), count as made after seeing the deletion. |
| `m` | `1`: written by a Board Sync merge, never by a tab's own change. |
| `u` | `1`: written by the Undo of a merge, so that other devices can say "The laptop undid …". |
| `mv` | From 2026.12.25-3: written by the board as it moved First/Then's old photos, not by a change of anyone's. On a window's `data:`, the fingerprint of the content it moved. The record keeps the `base`, `u`, and `updatedAt` of the one it stands in for. On an image it put in Mine, `1`. |

`settings` is written as a **patch**: only the keys a change gave are put over the stored record, inside the
transaction (and the keys an older 21Board used, `devWidgets`, `awakeFrom`, and `awakeTo`, are dropped), and
`deletedBoards`/`deletedAt` change only by adding or removing a page, so a tab with an old copy of the settings can't
write its old lists (or `boards`) over newer ones. For the same reason a settings patch still waiting in a tab is
never dropped when another tab's settings arrive: the tab shows them with its patch over them, then writes it.

The ledger (`link:mine-<uid>`, below) remembers what a merge wrote to a part (`applied`) until a change based on it
is written, so a change another tab made without the merge is found to be one whenever it is written: it becomes a
clash, both kept, never an overwrite.

A tab that hadn't seen a merged page scale may save the page at its old one. The merged scale is put back, and the
page's windows are read at it again, so none counts as moved. A window that tab moved too stays where it showed it.

### When storage fails

- **Nothing is written before the stored board has been read.** At start-up the database is opened (tried up
  to three times, 10 seconds at most each) and every record is read (tried twice; then one by one, so a single
  unreadable `media`, `data`, or `conf` record is left out, and left as it is, instead of hiding the board).
  If that fails, or start-up throws, the tab shows a message with *Try again* and stays read-only.
- **A failed write is kept.** The changes stay queued in the tab (a newer change to the same record wins) and
  are tried again with the next change, after 5 seconds, then every 30. Meanwhile the board shows *Not saved*,
  and Export includes the queued changes. An error that means "out of space" (`QuotaExceededError`, or a
  message about quota, no space, or a failed blob write) first makes room in Board history, a little at a
  time (the photos kept with older versions, then the 10 oldest versions; see README, "Board history"), and
  retries after each step, up to 4 times. If the transaction still fails, its records are written one at a
  time, so only the ones that can't be stored stay queued.
- **Export doesn't need the database.** It reads the stored records, but what the tab holds stands in for
  any record that can't be read, and for all of them if the read fails or takes longer than 8 seconds.
- **A database that is gone under an open board is written back.** If reopening the database creates it
  anew (`upgradeneeded`) after the board was read, the browser has thrown the old one away. The tab queues
  every record it knows of, with the value it holds, to be written where the record is missing (never over
  a record another tab has written since), ignores what it reads until that is done, and shows *Not saved*
  for as long as it can't be done. Board history is in the same browser storage and may be gone too.
- **Where the browser blocks IndexedDB**, or the teacher chooses *Use 21Board without saving* after a failed
  start, the same records are kept in memory for that session and nothing is announced to other tabs.
  After a failed start, Board history (its own database) still works: earlier versions can be gone back to
  on that unsaved board, and versions of it are saved as usual.

---

## The .21board file

**Export** (Widget Picker → ⤓) downloads a UTF-8 JSON file with the `.21board` extension.
**Import** (Widget Picker → ⤒, dropping a file on the board, or opening one with the installed app
on Chrome) reads it.

```js
{
  "format": "21board",            // required
  "formatVersion": 1,             // 2: it names pictures in a Board Sync folder's Photos/ (below); a newer one is refused with a message
  "kind": "full",                 // "full" = backup, "template" = layout only
  "exportedAt": "2026-11-09T18:30:00.000Z",
  "generator": "21Board 2026.11.12-1 (3fa9c1d2)",   // the release that wrote the file: name and build (for people; never read back)
  "viewport": { "width": 2400, "height": 1350 },   // the space the rects are in (the 16:9 board, grown to fit every window)
  "theme": "light",
  "accent": "blue",               // the accent shown: one of the six, or a custom color "#rrggbb"
  "widgetLanguage": "en",         // the default widget language (from 2026.11.28-1; a file without it leaves it as it is)
  "board": {
    "name": "Room 12",
    "background": { "color": null, "pattern": "dots" },
    "scale": 0.8,
    "shape": "16:9",
    "uid": "7c1e…"                // full backups only: which board this is
  },
  "media": { "background": { "data": "data:image/jpeg;base64,…", "w": 2560, "h": 1707 }, "look": { "on": true, "fit": "fill", "focus": { "x": 0.5, "y": 0.5 }, "fade": 0 } },   // full backups only; a device file names the photo instead (below)
  "instances": [
    {
      "widgetId": "timer",
      "instance": 1,
      "open": true,
      "maximized": false,
      "z": 3,
      "rect": { "x": 40, "y": 40, "w": 380, "h": 300 },
      "language": "es",           // the window's language: "es" | "ru" | "uk" (none: English), in templates too
      "config": { "sound": true },
      "data": { "duration": 300000, "remaining": 300000, "endsAt": null }
    }
  ]
}
```

| | `kind: "full"` | `kind: "template"` |
| --- | --- | --- |
| Open windows | ✅ | ✅ |
| Closed windows | ✅ | ❌ |
| `config` | ✅ | ✅ without the teacher's own words (`typed` in `widgets/registry.js`) |
| `data` (content) | ✅ | ❌ always `null` |
| `media.background` (photo) | ✅ | ❌ (a template is for sharing; a photo may show the class) |
| The teacher's own images (`pinned`) | ✅ | ✅ |

A file's `21timer` window reads as a Timer, and its `image` window as a Player, as under `data:…` above. So does a
Picture pin in its `pinned`. *Add to this page* gives it a new `wid`, as it does every window.

**A device file** (Board Sync, see `link:sync` above) names each page's photo in the folder's `Photos/` instead of
holding it, so it stays small (a page with no photo has no `media`):

```js
"media": {
  "background": { "file": "3fa9c1d2e4b5a6f70123456789abcdef.jpg", "w": 2560, "h": 1707, "bytes": 412345, "name": "class.jpg", "addedAt": 1762713600000 },
  "look": { "on": true, "fit": "fill", "focus": { "x": 0.5, "y": 0.5 }, "fade": 0 }
}
```

`file` must be exactly 32 lowercase hex digits and `.jpg`, `.png`, or `.webp`; anything else (a path, `..`, another
name) is read as saying nothing about the photo, and the device keeps its own. Opened with Import, such a file
gets the photo from `Photos/` in the folder this device is linked to, or from this device if it has it.
Otherwise the device keeps its own. To give a board to someone, use Export, since the board files in the folder
don't hold their photos. Exports, backups, and Board history work as before, with the photo inside or left out.

**Pictures and PDFs in windows.** A device file, and a Board history copy in the folder, names each picture in a window's
content in `Photos/` instead of holding it. A picture is a base64 `data:` URL in a top-level field of `data`, or one
field down, such as a Player's `picture.src`, at least 32,768 and under 16e6 characters long. In `b21pics`, and in one
of the teacher's own images, it can be shorter. Its first bytes make it a PNG, JPEG, GIF, WebP, AVIF, or PDF. Its base64
is standard, so the picture read back is the same string. Board history keeps each picture of 32,768 characters or more
once, too. The rule holds for every widget. Anything else stays in the file, a small icon too. A PDF counts as a picture
here, as `<fingerprint>.pdf`. A device on 2026.11.18-15 or later, but older than 2026.12.07-5, can't read one: it skips
that window and merges the rest, never taking the skip as a deletion, and its tidy never deletes a `.pdf`.

```js
"data": { "videoId": null, "videoUrl": "", "picture": { "src": { "b21photo": "3fa9c1d2e4b5a6f70123456789abcdef.gif" }, "w": 480, "h": 360, "name": "Volcano.gif", "bytes": 61234 }, "history": [] },
"vh": { "data": "k2j3h4a9b0" },        // device files only: the fingerprint of the content with its pictures in it
"pending": { "data": [{ "v": […], "val": { … }, "h": "…" }] }   // a pending version that names a picture has its fingerprint too
```

`b21photo` is the picture's file in `Photos/`, the object's only key. A device file or history copy that names one
is `formatVersion: 2`. One that names none stays 1, as every export is. Every device file's `sync.v` is 2, 3, 4,
5, or 6. In a device file, a name counts only as a plain fingerprint with `vh.data` beside it. Otherwise the window is
skipped.
Opened with Import, or with *Go back* in Board history, each picture comes from this device if it has it, or from
`Photos/`. One that can't be read in time leaves its field empty (`null`), and 21Board says so. An earlier release
refuses such a file ("made by a newer version of 21Board"). An export always holds its pictures.

**Pins.** A full export writes each pinned window with its pin's content, config, and language, so an older 21Board
opens it with everything in it, and with `"pin": "<wid>"`. A top-level `pinned` lists pins:

```js
"pinned": { "instances": [ { "widgetId": "name-picker", "instance": 1, "wid": "name-picker@1794460416170", "name": "Period 3",
                             "rect": { "x": 0, "y": 0, "w": 460, "h": 420 }, "createdAt": 1794460416170,
                             "language": "es", "copyOf": { … },      // when set
                             "config": { … }, "data": { … } } ] }    // when no window in the file shows it
```

- A backup of the whole board (*All pages*, and a full backup of a board with one page) lists every pin. A page export
  of a board with several pages, and a Board history version, list the pins its windows show, plus those an action
  changes (see Board history).
- An entry carries `config` and `data` when no window in the file shows that pin, when an action named it in a Board
  history version, and always in a device file. Otherwise its windows carry it.
- Reading: an entry's `data`/`config`, when present, is the pin's content and wins over any window's. Without them, it
  is the first window's in the file that shows the pin. A window whose `pin` the file's `pinned` doesn't name comes in
  as a regular window, with its content as its own. A file never pins 21Sketch or 21DocCam, so their windows
  come in as regular ones too. A page whose `board.uid` is `pinned-widgets` gets a new one.
- Every export (from 2026.12.25-4) lists the teacher's own images there too, each with its name and bytes, as
  `my-image` entries (*The teacher's own images*, above). Opened, each goes into Mine unless it's there already.
- A template has no `pin`, and only those images in `pinned`: each pinned window is a regular window with the pin's
  config and language. A release from before 2026.12.25-4 skips a template's `pinned`.
- Entries with `unpinned` (only "Before erasing everything" has them) are read only when going back to that version.
  Import drops them. *Recently unpinned* is never in a file otherwise.
- Importing, the pins and the page go in one transaction, and a pinned window gets no `data:` or `conf:` of its own:

| | A pinned window whose pin is here | Whose pin isn't here, named in `pinned` | Pins in `pinned` no window shows |
| --- | --- | --- | --- |
| *Replace this page*, *Replace all pages*, going back | pinned; the pin takes the file's content | the pin is added; pinned | taken if here, added if not |
| *Open as a new page*, *Add to this page*, *Add these pages*, *Duplicate this page*, Board history › *Bring back* | pinned; the pin keeps its content | the pin is added; pinned | added if not here |

  *Add to this page* gives a pinned window the lowest free number from 1000. The import's Undo removes the pins it
  added and writes back those it took over. Older 21Boards skip `pinned` and `pin`.

Optional, ignored by older readers: `instances[].createdAt` (which window is which, kept by Board history),
`history: {at, kind, label, by, from}` (a Board history copy), `media.ref` (a photo kept in Board history), and
`pages` (below).

### Every page in one file

*Export → All pages*, *Back up now*, and the backup reminders save every page. With one page that is exactly the
file above. With more, it is **still `formatVersion: 1`**: the file is the page that was shown, as above, plus
`pages`, every page in order, with `{ "main": true }` in that page's place:

```js
{
  "format": "21board", "formatVersion": 1, "kind": "full", "viewport": …, "board": { "name": "Math", … }, "media": …, "instances": [ … ],
  "pages": [
    { "viewport": …, "board": { "name": "Morning meeting", "uid": "…", … }, "media": …, "instances": [ … ] },
    { "main": true },
    { "viewport": …, "board": { "name": "Reading groups", … }, "instances": [ … ] }
  ]
}
```

A copy of 21Board from before pages ignores `pages` and opens the file as one board (the page that was shown).
Only an all-pages export, or any export from a device with one page, counts as a backup for the reminders. If
storage can't be read, the other pages come from what the open tab holds. If part of a page still can't be had,
the file is made anyway, the teacher is told which pages are incomplete, and it doesn't count as a backup.
*Export → This page* writes the one-page file exactly as before.

Importing a one-page file offers three choices:

- **Open as a new page**, the suggested choice. The file becomes a new page right after the page shown, with the file's
  name, background, photo, size, and shape, but not its theme, accent color, or default widget language. It
  keeps the file's `board.uid` unless a page on this device already has it (then it gets a new one), so the same file
  opened on two linked devices is one page. Undo takes the page away again.
- **Replace this page** removes this page's windows and content, then loads the file, with its board name,
  background, theme, accent color, and default widget language. The page keeps its `board.uid`, whatever
  board the file was. With Board Sync, the new content reaches the same page on the other devices as edits. The
  theme, accent color, and default widget language count as a choice made on this device, so they reach
  the other devices too. The dialog says so when they differ from this board's. Its Undo goes back to the version
  saved before, and chooses again the theme, accent color, and default widget language it replaced.
- **Add to this page** keeps everything here, including the theme, accent color, and default widget language, and
  adds the file's windows, each in its own language. Each gets the next free instance number for its
  widget, and windows are nudged into free space. Each added window gets a new `wid` and a `createdAt` of its own;
  *Replace this page* keeps the file's `wid`s (or makes the default from their `createdAt`), so a restored backup of a
  page is the same windows on every device.

Importing an all-pages file offers two choices:

- **Add these pages**: each becomes a new page, after this device's pages, as with *Open as a new page*.
- **Replace all pages**, asked again: the file's pages are added, then this device's pages are deleted, with Undo
  for 20 seconds, which brings them back and takes the new ones away. The file's pages keep their `board.uid` even
  though the pages they replace have it, so a restored backup is the same boards in the Google Drive folder.

Either way it is all or nothing. If a page can't be added, those that were go again and this device's pages stay.
The theme, accent color, and default widget language stay as they are.

A file brings up to 1,000 pages. On each, the 100 open windows in front stay open. Any more come in closed, with their
content.

*Replace this page* keeps this page's background photo unless the file brings one. It takes the file's `scale` and
`shape`, so the board looks exactly as it did, zoomed to fit this screen. A file from before board sizes existed is
fitted into the 16:9 board. *Add to this page* fits the file's whole board into this one with one uniform factor,
keeping shapes and spacing.

---

## 21Board apps

A widget running as an app of its own (README, "21Board apps") keeps its work in a database of its own.

| | |
| --- | --- |
| Database | `21Board-apps` (version 1) |
| Object store | `records`, each value under its key |

| Key | `value` |
| --- | --- |
| `data:<id>:<n>` | The window's content, in the widget's own shape, as on the board |
| `conf:<id>:<n>` | The window's config, the same |
| `app:<id>:<n>` | `{ lang, look, accent }`. `look` is `"auto"`, `"light"`, or `"dark"`. `accent` is one of the board's six. |

- **Numbers.** `<n>` is the window's number, 1 and up. Each open window holds the Web Lock `21Board app <id> <n>`. A
  new window takes the lowest number no window holds, with that number's work, as reopening a closed window on the
  board does. A tab keeps its number in sessionStorage (`21app:<id>`), so a reload keeps it. The widget's `instance`
  is 2000 + `<n>`.
- **Reset…** deletes the window's `data:` and `conf:` records and keeps `app:`. Undo writes them back. The board's
  *Erase everything* leaves this database alone.
- **Reading with care.** A missing or unreadable record is none. A `lang` the widget doesn't have, any other `look`,
  or an unknown `accent` reads as the device's language, `"auto"`, and `"blue"`.
- **Storage.** Blocked, or not open in 5 seconds, the work stays in memory until the window closes. Once open, a write
  that fails is tried again every 5 seconds with the latest value. If the database closes under an open window, the
  app opens it again and writes the window's work back.
- **Never saved.** The widget's status, the window's size and place, the tab or strip and `?menu=`, which page of
  Settings is open, the list, the mini window, and the update offer.
- **Never anywhere else.** The board's database, Board Sync, Board history, exports, and backups never hold it.
  Clearing the site's data in Chrome clears both.
