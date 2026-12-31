# Board Sync

For developers. How one board stays the same on every device through a Google Drive folder.

- What teachers see: README.md, [Board Sync](../README.md#board-sync).
- The records: [DATA-FORMAT.md](DATA-FORMAT.md), the `link:` records and the .21board file.
- The code: `board.js` section 13b, `Link` (the folder, rounds, set-up, and Settings), and section 13d,
  `MergeUI` (what a merge did, and its Undo). `board-merge.js` has the merge itself, pure, with no DOM, storage, or clock.
- The tests: `tests/merge.js` runs the merge in Node. The Board Sync suites play two or three devices in a browser.

**About this page.** The first spec, from November 2026, was lost. This page was rebuilt from the code in December
2026, so it says what the code does. It keeps the section numbers that comments in `board.js`,
`board-merge.js`, and `tests/merge.js` cite. Sections nothing cites are folded into the ones around them. Where the code and this page
disagree, the tests decide.

## The idea

- **One file per device.** No file ever has two writers, so Google Drive can't drop one of two writes. Each device
  writes its whole board to its own file in the folder and reads the others'.
- **Part by part.** Each device merges the others' files into its own records, one small part at a time: a page's
  name, a window's place, its content. Each part carries a version, `[by, vv, t]`: the device that changed it last, a
  version vector, and the change's wall-clock time. Comparing vectors answers "did only one side change this?" with no
  base copy kept.
- **The ledger** (`link:sync`, `link:mine-<page uid>`, `link:pinned`) holds this device's fingerprints and versions,
  never the board's values.
- **No Google.** ChromeOS keeps the folder the same on every device. Board Sync only reads and writes files there,
  through Chrome's folder picker. Chrome and Edge only.

The folder holds the device files, `Photos` (each picture once, named by its SHA-256), `Board history` (copies, about
one an hour), and `About this folder.txt`. Google Drive's copies, such as `Photos (1)`, are read too. Other files are
left alone.

## 3. Records

### 3.1 Parts

- **A page:** `name`, `look`, `size`, `pos`, `photo`, and `photoLook`. An edit to any but `pos` that the deleting
  device hadn't seen brings a deleted page back.
- **A window:** `rect`, `open`, `data`, `conf`, `label`, `language`, `pin`, and `name`. Only `rect`, `open`, `data`,
  `conf`, and `label` bring a deleted window back.
- **The board:** `theme`, `accent`, `letters`, `accentColor`, `widgetLanguage`, and `motion` (§4.6).
- **Pins** go through the merge as one more page, with uid `pinned-widgets` and board id 0. Its windows are the pins,
  in `pin:`, `pdata:`, and `pconf:` records. Its ledger is `link:pinned`. It never shows as a page.
- A pinned window shows its pin's content and language. It has no records of its own for them.
- A window's stacking order isn't a part. Changing only that is never a change. A page takes the order along with a
  change, from the device whose change is the latest. A window that device hasn't heard of stays in front.
  While someone types in a window here, the order waits for a later change.
- `language`, `pin`, and `name` get no version while they're null and were never chosen. So a device that updates
  never stamps English over a language chosen elsewhere, and a board without pins keeps its fingerprints.

### 3.4 What it accepts

- **A stale tab.** A merge writes a record while another tab has a change to it waiting. The change is written as it
  is, and the next round finds both and keeps both.
- **A lost ledger,** when the browser throws the database away. It's rebuilt from this device's own file in the
  folder. With no file, the folder's board is joined as on a first set-up. Then deletions made here that no other
  device had are gone, and values made here are stamped as new, so one replaced elsewhere meanwhile may win again.
- **A Board history version** is read as a file is: a pinned window with its pin's content then, and its Recently
  unpinned entries.

### 3.5 Devices, folders, and numbers

- **Each device** has an id of 12 characters and a name. Its file is matched by the id inside, never by its name.
- **Linking a folder.** The first look picks a mode: *seed*, for an empty folder, sends this board there. *join*, for a
  folder with a board on a device that never synced, puts this device's pages after the board's. *take*, for another
  board, switches to it. *carry*, for the same folder again, carries on. The first round deletes nothing anywhere,
  and merges this device's own file too.
- **Switching** to another folder's board isn't held back by a busy window. A Board history version saved before
  switching keeps what it showed.
- **A cloned profile.** A file with this device's id that this device didn't write is merged as a peer. Then this
  device takes a new id, and its old files go.
- **Old files.** An unlinked device's file is removed 60 days after it left. A device whose file has been missing for
  a year no longer holds deletions back.
- **Tombstones.** A deletion goes once this device has held it 30 days and every device's file shows it. It's noted
  in `sync.dropped` for 30 days more, so files that still hold it can't bring it back.
- **Window numbers.** A pinned window's number starts at 1000. Starting 21Board can move a window's number. Its
  records move to the new key with the same values.

### 3.6 Recently unpinned

A merge that removes a pin here adds an entry to Recently unpinned, unless the same merge leaves the pin's content in a
window here. Entries stay on this device only, for 30 days, with *Bring back*.

## 4. Merge rules

### 4.1 The rules table

| What changed | What happens |
| --- | --- |
| A part, on one side only | It's taken. |
| A part, on both, to equal values | One version, and no copy. |
| A window's content, on both | Both are kept. The later stays in the window, and the other becomes a copy beside it (§4.2). |
| A window's content, emptied on one side and changed on the other | The content wins, with no copy. |
| Any other part, on both | The later change wins. Board history keeps a version from before. |
| A window moved on one side and typed in on the other | Both apply. |
| A page's scale on one side, and a window moved on the other | The move lands right at the new scale. |
| A page or window deleted on one side, and edited on another that hadn't seen it | It comes back, with the edit. |
| First/Then's old photos, moved by the board on one side or both | No one's change, and no copy. A change made without seeing the move wins, and its photos move again. |

A widget with `clash: 'later'` in widgets/registry.js, such as the Timer, To Do, the Player, or Weather, makes no
copy. The later content wins. A Mini Browser's bookmarks are typed, so the other version's join the later list, up to 60
(`joinMarks`). Later means the version's time. Of a deletion and a shown version with the same vector,
the larger fingerprint wins, so every device picks the same one.

### 4.2 Copies

- The copy of a losing version is made by the device that wrote it, or by any device once that one is idle for 2
  minutes or gone. So each copy is made once.
- A copy is a regular window beside the original, labeled with the original's `wid` and the device, such as "Copy ·
  9:41 AM". Its `wid` is the original's root, `~`, and 6 characters, so a copy of a copy is no longer.
- A copy keeps the original's language.
- A pin's copy is a copy pin: the same name, a copy label, closed, at the original's size.

### 4.3 Deleted and back again

A page or window deleted and brought back has the values of the files that brought it back. It may bring back, as a
copy, a version its own device had typed over. That's clutter, never a loss. A pin made again over its tombstone, by
*Bring back*, comes back on every device.

### 4.6 Theme, accent color, text style, default widget language, and Reduce motion

They belong to the board. The later choice wins on every device. A device that only ever had the defaults, or the
folder's, never replaces a choice. A choice made while unlinked counts when the same folder is linked again. Board
history and the Undo of a merge never change them. No file names Reduce motion until someone turns it on, and a change
to it says nothing. Turned on before a device links, it counts when the folder doesn't name it yet.

### 4.16 Widgets that can't be pinned

A district app, or a widget uploaded in Developer mode, is never pinned. A file or a merge that pins one brings its
windows as regular ones.

### 4.17 A take brings every pin

A take stamps the pins' page into the new ledger. Every pin here joins that board, even one it unpinned, since the
device's counters carry over. Its values may win over a change made there meanwhile, by design.

### 4.18 Pinned windows in Board history

A version saved before an action keeps a pinned window with content of its own as a regular window with that content.
*Go back…* on a window finds its versions by `wid`, and for a pinned window, any window of its pin.

### 4.19 A file's pins

On Import, a pin the file names that isn't here is added. With *Replace*, a pin here takes the file's content, config,
and language, in the same transaction as the page. *Replace all pages* saves a version of the page shown first, with
every pin it takes. Undo takes the added pins away and puts back the others.

## 5. Rounds

A round runs under the Web Lock `21board-link`, so one tab on a device runs it. The other tabs get the result through
the sync channel.

### 5.2 A round

1. Read this device's records and the ledger, in one read.
2. Stamp a new version on every part changed here since the ledger, from any tab or code path.
3. Read each other device's newest file that changed and isn't older than the one merged.
4. Join: for each part, the versions no other includes. Plan: the writes that show the joined state, honoring holds.
5. Save a Board history version first: always before a merge deletes something or settles a clash, and otherwise at
   most about once an hour on each page.
6. Write the result in one transaction (§5.4), show it (§5.5), and write this device's file if its parts changed
   (§6.1).

A round runs 3 seconds after the last change here, and at least every 15 seconds while changes keep coming. It also
runs when a look at the folder finds a changed file, every 5 seconds while 21Board is in front. When 21Board is hidden,
a send round stamps and writes, and reads nothing. A round's reading gives up after a minute, and then it only sends.
A round that doesn't finish, for an error in 21Board, is tried again after a minute (§8.2).

Nothing moves under a finger, a menu, or a dialog. A window saved in the last 12 seconds keeps its own version this
round, or for a minute while it has the keyboard. An open window menu or Pages menu holds a merge for a minute at most,
then closes.

### 5.4 The round's transaction

The merge's records, the settings patch, the ledger, and `link:sync` are written all or nothing. The transaction aborts
if a record changed since the round read it, or if Erase or Unlink happened meanwhile. The round then runs again, up
to 3 times.

### 5.5 Shown in this tab

During a gesture, a round's writes wait for its end, as other tabs' changes do. A record with a change of this tab's
still waiting isn't shown. A window whose content and settings the merge both removed starts again. Copies that arrive
on the page shown flash.

## 6. Device files

### 6.1 Writing this device's file

- **Its name** is `21Board (<device name>) [<4 id characters>].21board`, or 8 characters when another device's file
  already has the name. Renaming the device renames its file.
- **Inside,** the whole board as this device has it: every page, each part with its version, and a `sync` block with
  who wrote it, the folder's id, a sequence number, and a checksum. It's a full backup too. Import opens it.
- **Pictures** go to `Photos` first, so no file names a picture that isn't there. A file names them, and holds none.
- **When.** Only when its parts changed. At most every 20 seconds, but at once when 21Board is hidden, after an Undo,
  and at set-up. A failed write is tried again after a minute.
- **A new sequence number and write id** are noted before each write, so a crash can't look like another install.
- **Size.** Settings warns at 5 MB. At 20 MB it's too big to write.
- **Unlink and Erase everything** write it once more, with a note that the device left.

### 6.3 Reading device files

- A file that is cut short, mixes old and new bytes, fails its checksum, or is older than one already merged is never
  merged.
- A unit that isn't well formed is skipped. A missing unit is never a deletion.
- An id is text, and never the name of something every JavaScript object has, such as `constructor`. A unit with one is
  skipped. A page or window here with one, from an earlier release, gets a new id at the next round.
- A file from a newer 21Board, with `sync.v` above this release's, isn't merged. The board shows *Update 21Board*.
- A file with a First/Then photo the board moved is `sync.v` 5. 2026.12.25-2 would take the move for a clash.
- A file in Chrome that names one of the teacher's own images is `sync.v` 6. 2026.12.30-1 would lose its own image to it.
- A read gives up after 20 seconds. A file that failed is read again after 30 seconds.

## 8. What teachers see

### 8.2 What Settings says

The status says how things stand, who else is there, and anything waiting, such as "Up to date. This device’s latest
changes went to your folder at 9:42 AM. Shared with the smartboard." It says "Not synced. …" while changes made here
can't be written, or while rounds don't finish. *Syncing…* goes beside the folder's name, so the status changes only
when how things stand does.

While the folder can't be used, a note stays above ▦: *Reconnect folder*, *Folder unavailable*, *Not synced*, or
*Update 21Board*. *Not synced* also shows once two rounds in a row didn't finish. It goes by itself once one does.

### 8.3 What a round did

- The page shown says "Updated from the laptop." with Undo. A new message comes at most once a minute, and the one
  showing updates in place. Undo puts the page back on every device.
- Other pages change quietly, and say so once when next shown.
- A change to the theme, accent color, or default widget language says who made it, with no Undo.
- On a locked board, merges still apply, with no Undo.

## 12. Tests

### 12.2 The randomized run

`tests/merge.js` runs simulated devices changing one board while Google Drive delivers files late, out of order,
twice, as conflict copies, or not at all. Devices unlink, switch folders, lose their ledgers, and run older releases.
After a final full exchange, an oracle checks that every device shows the same board. Nothing anyone typed is lost
unless a device that showed it changed or deleted it. No clash is left, no version is copied twice, and nobody writes
again. Nothing deleted comes back unless someone edited it without having seen the deletion. The same run with plain
"later wins" content must fail, so the oracle bites. Never cut its runs to save time.

**For IT.** Nothing to set up in the Google Admin console. [CHROME-POLICIES.md](CHROME-POLICIES.md) lists what to leave
on.
