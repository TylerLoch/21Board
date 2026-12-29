# 21Board

**Build your own suite of smartboard widgets**

21Board is a small operating system for the classroom smartboard. Open widgets from the Widget Picker in either
bottom corner and arrange them in windows. Your work is saved on your devices, and you can export it to a file.
Widgets are built on their own and dropped in.

- Plain HTML, CSS, JavaScript, and SVG. **No libraries, build step, or server code.**
- Installable PWA that **works offline**
- **Private.** Your work is stored only on your devices and in your school Google account. 21Board has no servers to
  store data and doesn't store accounts. See [Privacy](docs/PRIVACY.md).
- **Online only when needed.** For updates, district apps, videos, the weather, polls, calendar links, and Live sync.
- Production: <https://boardapp.ccsd21.org>
- Guides: the [Teacher Guide](https://tylerloch.github.io/21Board/docs/teacher-guide/),
  [What's New](https://tylerloch.github.io/21Board/docs/whats-new/), and the
  [Calculator manual](https://tylerloch.github.io/21Board/docs/calculator-manual/)

---

## Try it

You don't need a server to try 21Board:

| Option | Setup | Works | Doesn't work |
| --- | --- | --- | --- |
| **Open `index.html` from disk** | Code → Download ZIP. Unzip it and open `index.html` in Chrome. | The Widget Picker, windows, every widget, saving, export and import, several tabs | Offline use and installing as an app. Both need `https://`. |
| **GitHub Pages** | Repo Settings → Pages → *Deploy from a branch* → the branch and `/ (root)` | Everything, offline and install too. An address the smartboard can open. | Nothing. Pages on a private repo needs a paid GitHub plan, and the site is public. |
| **Local web server** | `python3 -m http.server 8000` in the folder, open <http://localhost:8000> | Everything | — |

21Board uses only relative paths, so it works from a subfolder too, such as `https://example.org/21Board/`.

> **Keep test copies off the production host.** Browser storage is per site, so a test copy at
> `boardapp.ccsd21.org/preview/` would share teachers' real boards. Give staging a domain or subdomain of its own.

### Deploying

A release is a complete set of files with one name and one fingerprint. Before each upload:

1. **Change `VERSION` in `sw.js`.** It names the release with the date and a counter, such as `2026.11.12-1`.
2. **Run `node tools/release.js`.** It stamps `sw.js`, `board.js`, `board-words.js`, `board-merge.js`, `index.html`, and
   `sdk/app.js` with the name and the *build*, a fingerprint of every file. It stops if an app's folder is stale. Run it
   again after any change.
3. **Run the tests** with `node tests/run.js`. They fail if a file changed after the stamp.
4. **Upload every file together** to the static host. One folder holds them all, and nothing else.
   - **From GitHub:** open Actions, then the newest *Tests* run on `main`. Download **21Board-** and the version, at the
     bottom, and unzip it.
   - **Or make it here:** `node tools/pack.js <new folder>`.
   - **Leave out everything else in the repo.** Never serve `.git/`: anyone could download the whole history.
   - **Keep `keys.json`.** It holds the Google Calendar key and is the one git-ignored file to keep. Upload it once,
     beside `index.html`, and keep it when you upload a release. If it's lost, only Google Calendar links stop updating.
     A release never needs it to start or update. See [Calendar](#calendar).
   - **Keep `helper/21board-helper.crx` and `helper/update.xml` on the host,** if IT installs the 21Board Helper. Chrome
     gets it there. See [its README](helper/README.md#install).
   - **Leave none behind.** They're `sw.js` and the files it lists. A device saves its offline copy only when every one
     arrives, so one missing file keeps every device from working offline.

On the host, serve `manifest.webmanifest` as `application/manifest+json`. Most servers already do. Serve `sw.js`
with `Cache-Control: no-cache` if you can. Serve every file exactly as it is in the repository, with no minifying or
rewriting.

What devices do with a release:

- A device keeps **one complete release** for offline use and runs only that. The page, `board.js`, the SDK, and the
  widgets always match. The device saves a release only when every file matches the stamp, so a half-finished
  upload, a dropped connection, or a Wi-Fi sign-in page can't leave it with part of one. Until then it keeps the
  release it has, and tries again every hour and each time 21Board starts. The files that came wait on the device, and
  the next try asks only for the rest.
- An update downloads only the files that changed. The device copies the rest from the release it has, and checks
  each one against the stamp.
- Once a new release is saved, it installs itself when 21Board next starts, or when the board is seen again after an
  hour out of sight. Either way it waits while another 21Board tab or app is open. After an hour out of sight it also
  waits while a timer or stopwatch runs, a Player shows a video or slides, the board is in full screen or isn't saved,
  or a dialog or menu is open. It also waits while a Player shows a large PDF from the device. Until then, Settings
  opens with *A new version is ready* and *Update now* at the top. A 21Board app updates the same way, with *Update* in
  its Settings.
- An **urgent** release, stamped with `node tools/release.js --urgent`, doesn't wait for an hour out of sight. A board
  on an older release installs it after 10 minutes untouched, even in full screen. It still waits for everything else
  above. It also waits while 21Sketch, 21DocCam, a website in Mini Browser, or a Google file or Form is open. The board
  can't hear a tap in them. Later releases keep the mark. docs/RELEASING.md, "Urgent fixes", says when to use it.
- A board open 3 days or more says **“A new version of 21Board is ready.”** with *What’s new?*, *Update*, and
  *Later*. *What’s new?* opens the list of changes in a new tab and updates in the same tap. *Update* takes a second
  or two and restarts every open 21Board tab on the new release. The board and its content stay. A tab or app whose
  work isn't saved offers *Update* instead, so nothing is lost. After *Later*, a dot stays on the ▦ buttons and the
  Settings gear. After an update, the board says **“Updated to …”** once, with *What’s new?*.
- **Settings → About** shows the release the device is running, by name and build, such as `21Board 2026.11.12-1
  (3fa9c1d2)`. Exported files carry the same text. Ask for it when you need to know which version someone has.
- **Uploaded without a new stamp?** If step 2 was skipped, devices that have 21Board keep their whole release.
  Devices new to it run from the network with no offline copy, and Settings says *Offline copy unavailable*. Nothing
  breaks, and the tests in step 3 catch it first. Skipping only step 1 is harmless. The build still changes, so
  devices update under the old name.
- A browser can drop a device's offline copy. 21Board saves it again the next time it starts online. Until then,
  Settings says *Saving an offline copy…* or *Offline copy unavailable* instead of *Ready to work offline*.
- **The exception:** a tab with no offline copy yet, such as a first visit whose copy couldn't be saved, loads each
  file from the server as it needs it. If a release goes up while that tab is open, widgets opened afterwards are
  the new ones. The tab offers *Update* once the device has saved the new release.
- **A cache that keeps old files.** If a proxy or web filter keeps handing out an older `board-words.js`, even at its
  `?build=` address, the board still starts. Some labels show their keys instead, such as `lock.title`. With
  an older `board-merge.js`, the board says it couldn't start, since it never merges with another release's code. Clear
  that cache, or have it skip 21Board's files.

On a local server, the offline copy keeps serving the release it saved. To see a change, run `node
tools/release.js`, reload, then reload again a few seconds later. Ctrl+Shift+R loads the page from
the server at once, but open widget windows still come from the saved copy. Reload again, or close and reopen the
widget.

---

## Using 21Board

| | |
| --- | --- |
| **A new board** | Opens with *Welcome to 21Board!* Pick the language widgets use, then *Open an old board*, *Sync your board*, or *Get started*, which opens the Widget Picker. Opening a widget, adding a page or a background photo, or locking the board also ends it. Settings and Full screen don't. A board opened here opens straight in, with no questions and no Undo. It brings its own theme and accent color. The language picked here stays. *Erase everything* brings it back. |
| **Widget Picker** | The ▦ button in **either** bottom corner, so you can reach it from both sides of the board. Tap a widget to open it. Tap ▦ or anywhere else to close. |
| **Buttons** | The Widget Picker's bottom row: Help, Export, Import, Lock, Full screen, and Settings. Help opens the [Teacher Guide](https://static.ccsd21.org/21board/teacherguide/) in a new tab. |
| **Pages** | A page for each lesson or part of the day, with its own windows, content, background, and name. The Widget Picker's bottom row ends with **‹ Page 2 of 3 ›**. ‹ and › go to the page before and after, and on the last page › is **+** for a new page. Tap *Page* for the Pages menu. Tap a page there to go to it, or choose **New page**, **Duplicate this page**, **Rename this page…**, **Move left / right**, or **Delete this page…**, which has Undo. A new page takes this page's size, shape, and background color. Every tab on the device shows the same page, and 21Board opens on the page it last showed. With Board Sync, every device has the same pages in the same order, and each shows its own page. Widgets on other pages don't run. A Timer or Task Timer on another page still rings at its end, and a notice says “Timer 2 · Time’s up” with *Go to page*. |
| **Move a window** | Drag its title bar. In widgets without typing, such as Timer, Calendar, and Chance, drag anywhere inside. In widgets with typing, such as Notes, drag inside with two fingers. The Player's video or slides take every tap, so move or bring forward its window by the title bar. Windows snap next to each other and resist overlapping. Keep pushing to overlap anyway. Two people can drag two windows at once. |
| **Resize** | Tap a window to select it, then drag the handles at its corners and the middle of each side. Edges snap to line up with nearby windows and to match their width or height. Some widgets keep a fixed shape. |
| **Select a window** | Tap anywhere on it. It comes forward and gets an outline in the accent color, a stronger title bar tint, and resize handles. Tap the empty board to deselect. |
| **Window menu** | Tap the widget's name ⌄ in the title bar for its own options, **Zoom to fill**, **Language** where the widget has it, **Pin…**, **Reset…**, and **Close**. 21Sketch and 21DocCam have no **Pin…**, and swap **Reset…** for **Refresh** and **Open in new tab**. Some choices keep the menu open, so you can pick another. Tap outside to close it. Double-tap the title bar to fill the board. Double-tap the middle of a full window's title bar to restore it. A tap that slides a little still counts as a tap. On a keyboard, Enter on the window's name opens the menu, the arrow keys move, Enter chooses, and Escape closes. Tab brings each window to the front. |
| **Pinned widgets** | Tap the name ⌄, then **Pin…**, and name it. Pins show at the top of the Widget Picker. Tap one to open it on the page you're on, with everything in it. Every window of a pin shows the same, and closing one keeps what's inside. **Rename…** and **Unpin** are in its menu. **Edit** beside Pinned opens **Settings → Classroom → Pinned**, with both. Unpin keeps what's inside, in its window or under *Recently unpinned* for 30 days, with *Bring back*. |
| **Symbol Picker** | Tap the emoji beside an item, an activity, or a card to pick another, or a picture of your own. *Add image…* adds one, and so does a paste or a drop while the Symbol Picker is open. Name it, and a search finds it. An item with that name gets it by itself. The *Mine* tab has every picture you added, and *Recent* your last picks. Deleting a picture changes no window that uses it. |
| **Languages** | Every widget but the district apps comes in English, Spanish, Russian, and Ukrainian. Tap the window's name ⌄, then **Language**, and pick one. Only that window changes. **Settings → Classroom → Default widget language** sets the language new windows start in. Title bars and menus stay English. A window that switches starts again and keeps what it saved. Nothing goes online to translate. |
| **Close a window** | Its content is kept. Open the widget again to pick up where you left off. Several of one widget come back in order: 1, 2, 3. A pinned window opens again from Pinned. |
| **Export** | *Full backup* saves everything, closed windows too. *Blank template* saves the layout and widget settings with no content, to share with colleagues. Every export has every picture added to the Symbol Picker, with its name. With several pages, choose *All pages*, *This page*, or *This page as a blank template*. You get a `.21board` file. In Chrome and Edge on computers and Chromebooks, you choose where it goes, such as Google Drive. *Back up now* in Settings and the backup reminders always save every page. *All pages* keeps every pin. A *Blank template* leaves pins and their names out. |
| **Import** | Pick a `.21board` file, or drop it on the board. The suggested choice is *Open as a new page*. The others are *Replace this page* and *Add to this page*. For a file of several pages, choose *Add these pages* or *Replace all pages*, which has Undo. *Replace this page* keeps the page itself and takes the file's theme, accent color, and default widget language, and says so when they differ. With Board Sync, the new windows, content, theme, accent color, and default widget language reach your other devices too. Its Undo puts back the page, theme, accent color, and default widget language it replaced. The other choices leave the theme, accent color, and default widget language alone. A Board Sync device file opens as a backup of every page. |
| **Paste** | Ctrl+V or ⌘V opens a copied picture, PDF, or link to a video or Google file in a new Player. Dropping one on the board does the same. Other text goes to the selected window. In To Do, each line becomes an item. An animation copied from a web page pastes as a still. Open or drop its file to keep it moving. |
| **Different screens** | The board is 16:9 and scales like a picture to fit any screen, so your layout looks the same on a laptop and the smartboard. In Settings, *Fill* lets the board take any window's shape, and you can change the size of windows and menus. Opened from an iPad's or iPhone's Home Screen, the board stays clear of the top and bottom edges, so you can always grab a window. |
| **Board history** | Undo a big change, or recover from a curious student. Settings → Classroom → **Board history…** lists earlier versions inside Settings, beside the list. Tap one to see it in a third column, with a small preview and what changed. *Go back* restores the whole board, and can be undone. *Put back* brings back one window. Undo also appears after Reset, Delete, Close all, and Import. An empty board offers *Go back to an earlier version*. Each window's menu has *Go back…*, for that window's earlier versions. |
| **Lock** | Tap **Lock** in the Widget Picker, then choose. *Lock everything*: nothing on the board responds, but timers and videos keep going. *Widgets still work*: windows can't move, resize, or close, and widgets can still be used. Rows that erase or edit a teacher's work are grey, such as Picker's *Edit list* and Zones' *Start over*. The Calendar's marks and First/Then's cards don't change either. Either way ▦ stays put and won't open. A tap says “The board is locked.” A 🔒 sits in each top corner above ▦, in place of the screen shade's pull tab. To unlock, hold 🔒 for 2 seconds. Right after you lock, a notice shows this for 3 seconds. Tap *Cancel* on it to undo the lock. A quick tap on 🔒 shows *Hold to unlock*. On a keyboard, press Enter on 🔒, then *Unlock*. Every tab on this device locks and unlocks together. Messages show without their buttons or links. Links in Notes and window menus don't open a tab either. A video's own player can still link out. Under *Widgets still work*, a file dropped on the board asks to unlock first. *Lock everything* refuses it. |
| **Screen shade** | A pull tab in each top corner, above ▦, pulls a shade down over the whole board. It shows the page's background, or black, with nothing on it. It follows your hand and stops only all the way down or all the way up. Let go, and it goes the way you last moved it. A tap drops it or raises it. On a keyboard, press Tab to reach a pull tab. Down or End drops it, Up or Home raises it, and Enter or Space drops it or raises it. Timers and videos keep going behind it, with sound. Nothing on the board takes a tap while it's down, and paste and drops do nothing. The pull tabs follow the Widget Picker's corners and sit below an iPad's status bar. On a locked board the padlocks take their place, and the shade stays up. A lock from another browser tab raises it. A reload keeps it down. Any other start shows the board. Each browser tab has its own. |
| **Kiosk mode** | For a ChromeOS kiosk with no sign-in, add `?kiosk=yes` to the address. Full screen, Board Sync, Board in Chrome, and Live sync go away, and a red ✕ Quit follows the Settings gear. See [Kiosk mode](#kiosk-mode). |
| **Several tabs** | 21Board tabs and windows on one computer stay in sync. |
| **Updates** | A new version installs itself when 21Board starts, or when the board is seen again after an hour out of sight. It waits while a timer runs, a Player shows a video or slides, a dialog is open, or another 21Board tab is open. Until then, *Update now* is at the top of Settings. A board open 3 days or more says so, with *What’s new?*, *Update*, and *Later*. *What’s new?* opens the list of changes in a new tab and updates in the same tap. *Update* takes a second or two, and the board and its content stay as they are. After an update, the board says “Updated to …” once, with *What’s new?*. Settings → About shows the version in use. A 21Board app updates the same way, with *Update* in its Settings. |

A right-click or a long press shows no browser menu, except on links and in text boxes. Developer mode brings it
back. District apps and videos keep their own.

**For IT:** *Paste link* in a Player asks once to see the clipboard. A Chrome policy allows it ahead of time. See
[Chrome policies](docs/CHROME-POLICIES.md). Ctrl+V never asks.

### Settings

The gear in either Widget Picker opens Settings on that side. Rows marked › are groups. Each shows what it's set to,
such as a small preview, "Standard", or "3 windows". A tap opens it beside the list, and Settings grows to hold it.
Each column is a shade darker than the one before it. One group opens at a time, and its row stays marked. Tap the row
again to close it. A license in About opens beside About. Each column scrolls on its own. Groups start closed each
time Settings opens.

When the next column doesn't fit, it covers the one before it. ‹ and that column's name go back. The list stays in view
until only one column fits. An iPad held upright fits two at the usual size. On the right, the list stays at the edge,
and columns open toward the middle. The keyboard moves into a column as it opens, and Tab goes through Settings in list
order, each open group right after its row. Escape closes all of Settings.

- **At the top, when needed:** a save problem with *Back up now*, or *A new version is ready* with *Update now*.
- **Board Sync**, in Chrome and Edge: one board on all your devices, the smartboard too, through a folder in your
  school Google Drive. *Set up…* walks you through it, one step at a time. Once linked, it has three rows: the
  folder and how syncing is going, with *Change…* and *Unlink*; this device's name; and *Keep history copies in the
  folder*. When the board can't sync, it says what's wrong. Not in kiosk mode or the dev window. In Safari, Firefox,
  and on iPads, it says where it works. See [Board Sync](#board-sync).
- **Board in Chrome**, with the 21Board Helper: your board on any school Chromebook you sign in to. *Turn off* stops
  it on every one. Not in kiosk mode or the dev window. An experiment. See
  [Board in Chrome](#board-in-chrome-experiment).
- **Live sync:** changes show on two devices as you make them. With Board Sync on, devices on one folder go live by
  themselves, and a switch turns it off. Otherwise, *Show code* on one and *Enter code* on the other. Once live, it
  shows the other device's name. Not in kiosk mode or the dev window. See [Live sync](#live-sync).
- **Classroom**
  - **Pinned:** every pin, with Rename and Unpin. With Board Sync, on all your devices. *Recently unpinned* keeps a
    pin unpinned here for 30 days, with *Bring back*, on this device only. Shown once you pin a window.
  - **Default widget language:** English, Spanish, Russian, or Ukrainian, for windows opened from now on. Open windows
    keep theirs. With Board Sync, on all your devices.
  - **Go back to an earlier version:** *Board history…* opens Board history inside Settings, beside the list, in place
    of an open group. Tap it again to close it. A line here says when history is paused or short of space. See
    [Board history](#board-history).
  - **Close all windows** on this page. Their content is kept.
  - **Stay awake:** a switch that keeps the Chromebook, iPad, or panel from dimming and sleeping while 21Board is on
    screen. It uses the browser's screen wake lock. A screen that never sleeps never locks, so while it's on,
    Settings warns *This makes your account less secure.* Kiosks skip the warning, since no one is signed in. A line
    says when it can't work: in an older browser, when 21Board isn't served over https, or on a device that doesn't
    allow it. It needs Chrome 84 or later, or Safari 16.4 or later. As a Home Screen app, it needs Safari 18.4 or
    later. This device only. An old *School hours* setting reads as on.
- **This page ▸ Windows:** how many windows this page has, open or closed. Open the group to see each one, with Open
  and Delete. A pinned window shows its pin's name and Pinned, with no Delete. To rename the page, use ‹ Page › →
  *Rename this page…*.
- **Appearance**
  - **Theme:** Light, Dark, or Auto, the default, which follows the device's light or dark setting. With Board Sync,
    on all your devices.
  - **Background ▸** for this page. Match the theme, or pick a color. Light: White, Paper, Sky, Mint, Blush, and
    Lavender. Dark: Slate, Chalkboard, Navy, and Black. *Custom…* picks any color, and *Photo…* adds a photo. Once
    added, *Photo* is a choice with a tiny picture. Picking a color hides the photo and keeps it, and picking
    *Photo* shows it again. While it shows, tap its picture to choose what stays in view, and choose *Fill the
    board* or *Whole photo*, the fade, *Change…*, or *Remove*. The device and full backups keep the photo. Templates
    don't.
  - **Screen shade:** on by default. *Color*: *Board background*, the default, shows the page's color or photo, as an
    empty page does. *Black* is plain black. Color hides while Screen shade is off. This device only.
  - **Accent color:** Blue, Purple, Rose, Orange, Green, Slate, or *Custom…* for any color. A custom color adjusts to
    stay readable in Light and Dark. The accent colors widgets and tints every title bar. With Board Sync, on all
    your devices. A board that had Pink or Teal is now Blue.
  - **Board shape** for this page: *Widescreen*, the default, is 16:9 and the same on every screen. *Fill* uses the
    whole window. See [Board shape and size](#board-shape-and-size).
- **Advanced ▸** shows an amber dot when a backup is overdue: none for a week, or none yet after a week with windows
  on any page. *Back up every page* inside has the dot too. *Back up now* clears it, and so does Board Sync writing
  this device's file. Whether the browser will keep 21Board's data shows inside, under *Protected storage*, not as
  a dot.
  - **Widget Picker:** both corners, or only left or right.
  - **Screen shade:** which way it goes when you let go. *Gentle*, the default: even a slow pull counts, from about 1½
    inches a second on a 76-inch panel, and a hand that stops sends it to the nearer end. *Firm*: only a quick pull
    counts, from about a foot a second. Slower goes to the nearer end. *Back*: as Gentle, but a hand that stops puts it
    back where it was. A hand that rests 0.4 s has stopped. Shown while Screen shade is on. This device only.
  - **Clock in the corner:** *On*, *Off*, or *Auto*, the default. It shows the time and date beside the bottom right
    ▦, or beside the only ▦ when the Widget Picker is in one corner. *Auto* shows it only in full screen, where the
    device's own clock is hidden. That's ⛶ Full screen, F11, the Chromebook's full screen key, and kiosk mode.
    Taps go through it. It hides while that corner's Widget Picker is open. In a narrow window it shows only the
    time, or nothing. This device only. Before 2026.11.18-1 it was in Appearance. *Time and date*, the old default,
    now reads as *Auto*, and *Time* as *On*.
  - **Size of windows and menus** for this page. The default is 80%.
  - **Reduce motion:** off by default. On, the board and every widget skip their animations. When the device asks for
    less motion, it's on and can't be turned off here. It says *Set by this device.* With Board Sync, on all your
    devices. Never in an export. Not in the dev window or an app of its own. They follow the device.
  - **Moving windows:** *Windows stop at each other's edges* and *Drag windows from inside*. The first sets how hard
    you push to overlap windows: Off, Light, Medium, or Firm.
  - **Board history:** *Save a version automatically*, set to every 10 minutes while the board changes, every hour,
    once a day, or off. Below it, *Delete all versions*.
  - **Backups and storage:** *Back up every page*, with *Back up now* and when you last backed up. Whether 21Board
    works offline. *Protected storage*, which says whether the browser will keep 21Board's data, with *Install app*
    when that would help. Storage used, kiosk mode, and *Erase everything* for every page.
  - **Developer:** Developer mode adds the SDK Playground, the Noise Meter until it's ready, and *Test a widget*, which runs an unregistered widget
    from a file you upload.
- **About ▸** shows the version on its row. *What’s new?* beside it opens the list of changes in a new tab.
  Inside: the 21 gear, who made 21Board, the version, where your work is stored, the licenses in full, credits, and
  the goat. The dev window shows only the version and where your work is stored.

Background patterns, from Dots to Graph paper, are off for now. Each page keeps its choice. To bring them back,
uncomment the parts marked "Patterns" in `board.js` and `index.html`.

---

## Project layout

```
index.html              Board shell: markup + all CSS
board.js                Board shell logic (storage, sync, windows, picker, settings, export/import)
board-words.js          The board's own words
board-merge.js          Board Sync's merge
sw.js                   Service worker (offline copy, updates)  ← bump VERSION, run tools/release.js
manifest.webmanifest    PWA manifest; lets the installed app open .21board files in Chrome
icons/                  App icons (192 and 512 px), the 21 gear, and the goat (Settings → About)
fonts/                  Inter, the board's font, and its license, saved offline
sdk/board21.js          The SDK every widget includes (window.Board21)
sdk/board21-dev.js      The dev window: a widget opened outside 21Board runs in the real board
sdk/dev/board-shell.js  index.html's markup for the dev window (made by tools/build-sdk.js)
sdk/lab.html            Widget lab: paste a widget's HTML and try it in a real window
sdk/app.js              The app host: a widget in a window of its own. See 21Board apps.
sdk/app-words.js        The apps' words
sdk/emoji/              The shared Symbol Picker, its data, and the data's licenses
sdk/pdf.mjs             21Board's PDF reader, for Board21.pdf(): PDF.js, set up once and safely
sdk/pdfjs/              PDF.js, its WebAssembly parts, and their licenses
widgets/registry.js     The list of widgets, for the Widget Picker and the offline copy
widgets/<id>/index.html One folder per widget
widgets/<id>/words.js   A widget's words in English, Spanish, Russian, and Ukrainian
widgets/<id>/app/       An app's page, manifest, and icons, written by tools/apps.js, never by hand
widgets/_template/      Starter for new widgets, not registered
widgets/ccsd21.js       CCSD21's school years, shared by the Calendar and Weather
helper/                 The 21Board Helper, a Chrome extension for Mini Browser. See helper/README.md.
keys.example.json       The shape of keys.json, the Google Calendar key (never in the repo). See Calendar.
extension/              The labs Helper, a Chrome extension for Board in Chrome (labs only). See its README.
docs/WIDGET-SDK.md      How to build a widget; SDK reference; submission checklist
docs/TRANSLATING.md     How to translate and review a widget's words
docs/GLOSSARY.md        The words CCSD21 uses in Spanish, Russian, and Ukrainian
docs/AI-PROMPT.md       A prompt for staff building a widget with an AI tool such as Gemini, ChatGPT, or Claude
docs/21Board-AI-prompt.md  The full prompt alone, to attach to a chat. Written by tools/ai-prompt.js, never by hand
docs/DATA-FORMAT.md     IndexedDB layout, sync protocol, .21board file format
docs/ROADMAP.md         Big changes saved for later: shared widget storage, telling copies of a widget apart, other languages
docs/RELEASING.md       The steps for every release
LICENSE                 Apache License 2.0 (the code)
LICENSE-DOCS            CC BY 4.0 (the documentation)
NOTICE                  Copyright and credits that copies keep
tools/release.js        Stamps a release with its name and build. See Deploying.
tools/apps.js           Writes each app's folder from the registry. --check finds a stale one.
tools/ai-prompt.js      Writes docs/21Board-AI-prompt.md from docs/AI-PROMPT.md. --check finds a stale one.
tools/words.js          Checks every words table, and moves words to and from the review Sheet
tools/wordy.js          Finds the words still written in board.js, for tools/words.js
tools/words-left.json   Words in board.js with no row. It stays empty.
tools/ccsd21.js         Checks CCSD21's school years. See Calendar.
tools/helper.js         Writes the 21Board Helper's manifest and rules for one 21Board address. --check finds a stale file.
tools/labs-helper.js    Writes the labs Helper's manifest for one 21Board address (labs only). --check finds a stale one.
tools/emoji.js          Builds sdk/emoji/ from emojibase-data and tools/emoji-school.js, the School tab's pictures and words
tools/vendor.js         Lists the third-party files and their hashes. See Third-party files.
tools/make-glossary.py  Builds docs/GLOSSARY.md and tools/glossary.json from one list
tools/test-halves.js    Runs tests/run.js as two halves at once. See Tests.
tools/ci-wait.js        Waits for GitHub to test a push and prints the failures. See Tests.
tools/ci-tested.js      Says how much of the tests a push needs. See Tests.
tools/morning.js        Opens an issue when the morning test fails. See Tests.
tools/pack.js           Puts the files to upload for a release in one folder. See Deploying.
tools/changed.js        What a commit changed: which widgets, and which docs. See Tests.
tools/flakes.js         Shows which suites fail on GitHub, and how often. See Tests.
tools/release-workflow.js  Builds, reviews, and fixes a release with Claude Code. See docs/RELEASING.md.
tools/release-name.js   Names a release's run after the release, and checks the script runs. See docs/RELEASING.md.
tests/run.js            Runs the browser tests. See Tests.
tests/quick.js          Runs the checks that need no browser, in about 10 seconds. See Tests.
tests/words.js          The Node test of the words tables and the SDK's words engine
tests/calendar-engine.js  The Node test of the Calendar's dates, .ics reader, and links
tests/mini-browser-engine.js  The Node test of Mini Browser's addresses, bookmarks, and the math of Zoom and Crop
tests/suites/<area>.js  The browser tests, one file per area, such as calculator.js or board-sync.js
tests/safari/           A few checks in Safari's engine, each night. See Tests.
tests/lib.js            What the suites share: ok(), page helpers, fixtures, and stand-in sites
tests/titles.js         How typed words match a suite's title, for tests/run.js and tools/flakes.js
tests/timings.json      How long each suite takes, to split the tests evenly
tests/uses.json         What each suite uses, so a push tests only what it changed
.github/workflows/tests.yml  Runs the tests on GitHub for every push. See Tests.
.github/workflows/vendor.yml  Asks npm each month for newer third-party versions. See Third-party files.
```

### Included widgets

| Widget | Shows off |
| --- | --- |
| **Timer** | Wall-clock state that stays in sync across tabs, `requestAttention`, checkable menu items; six alarm sounds made with Web Audio, with no sound files, under Sound. Three big buttons: Reset, Start, and +1:00. Start reads Pause while it runs, and Resume while paused. Presets while set, and Subtract one minute in its menu. A dial pad after the presets opens a keypad. 7 3 0 is 7:30, up to 23:59:59. Number keys type a time too. A small window grows while the keypad is open. Undo in its menu takes back the last 20 changes to the time, and is saved with its content. Time that ran never comes back. End time in its menu shows when it ends while it runs, such as Ends at 10:42 AM. It turns amber near the end, 1 minute by default, and Warning sound adds a soft tone then. The warning is worked out on every render and never saved. While paused, a pause sign sits behind the time, in a light tint of the accent. At the end, Time’s up! takes the time’s place. Nothing flashes. The title bar pulses, and the window comes to the front unless a menu, a dialog, a drag, or typing is under way. The sound rings for 10 seconds at first. *Rings for* under Sound picks once, 10 seconds, or 30 seconds. Its choices are greyed under No sound. One Timer rings at a time, and any tap stops it. Start over runs the same time again. A sound more than a minute late doesn’t ring. With Board Sync, the smartboard rings, else the device where Start was tapped. Yesterday’s time’s up opens ready, and so does one closed at time’s up. A new Timer takes the sound, warning, and ring of the Timer changed last. Space, R, ↑, ↓, and number keys on a keyboard, and a polite live region for screen readers. New windows open at 520 × 360, side by side (`several`). It draws only when the second changes |
| **Stopwatch** | Wall-clock time and laps kept in step across tabs. Start, Stop, and Lap act when the finger lands and never move the window. A Start held 2 seconds stops the run when the finger lifts. No setting moves Lap or Stop. Lap list grows a small window with `setMinSize` and scrolls by touch. Beat the record keeps the earlier records, so Bring back never loses one. A run races the best time chosen at Start. Records are content, so templates never carry them |
| **Task Timer** | A schedule of activities as a pie, each picture centered in its slice and the names under it, with a countdown kept in step across tabs. Three buttons: Start or Pause, Next, and +1:00. Undo takes back the last 20 changes, from its menu, and is saved with its content. Times read as the Timer's do, such as 09:12 or 1:05:00. An activity's end rings the Timer's sounds, set ahead on the sound's own clock. They ring for 10 seconds at first. Any tap stops them. *Rings for* under Sound picks once, 10 seconds, or 30 seconds. One copy rings, one ring at a time with the Timer. With Board Sync, the smartboard rings, else the device where Start was tapped (`ring`). Time's up! shows over the next activity, and Keep going starts it. Keep going is on at first. It's a checkbox at the top of the editor and a row in its menu. Off, the next activity waits for Start. In the last 2 minutes the time and the pie's edge turn amber, with Almost done, and a Traffic Light or Clock follows it (`timers`). A To Do can follow its schedule (`schedule`). Almost done takes two lines where one would be small. On another page, the board rings each end once and says “Task Timer · Time’s up” with *Go to page*. The last says “Task Timer · All done”. With Keep going, it moves on there too. The window catches up when its page shows. The schedule ends on 🎉 All done. Add activity opens a sheet of 22 class activities from the picture cards (`widgets/cards.js`), each with its minutes, and Type a name. Its emoji follows the name once typing pauses (`suggestEmoji`), and the shared Symbol Picker opens beside the window to change it, its search starting with the name (`pickEmoji`). A row's picture opens it too. A card's name shows in the window's language. Each row has − minutes +, held to go faster, and ⋯ for six colors, Duplicate, Move up, Move down, and Delete. The window grows while its editor is open (`setMinSize`). Edits save as you type, and it keeps running. The title bar shows the time, then the activity, such as 12:34 · 📖 Reading (`setTitle`). New windows open at 560 × 420. Sharp at every Size, and clear of `corners` when it fills the board. A polite live region for screen readers. Moves from inside, but not while its editor is open (`setDragFromContent`) |
| **Calendar** | Day, Week, Month, Year, and Written description, in four languages. Each month has a color of its own, and Year shows each month on its own tile. A tap rings a day for the class. A long press or Edit Calendar marks it. Marks and imported dates are *content*, so templates never carry them. CCSD21's days off ship in `widgets/ccsd21.js`, shared with Weather and checked by `tools/ccsd21.js`. Count down to and Day of school count school days. Import .ics takes a file, pasted text, or a link. A public Google Calendar link is read through Google's Calendar API with the key in `keys.json`. Other links use plain `fetch()` where their site allows it. See [Calendar](#calendar) |
| **Clock** | Style has Analog, Digital, and Date, in any mix. Words writes the time out under the clock, such as five twenty-seven p.m. Look › has the Simple, Old, and Teaching faces, and an LCD look that glows as LED look in dark theme. Analog and digital sit side by side when wide and stacked when tall. The date goes beside or under them, as a stack or one line, whichever keeps the clocks biggest. Two or three views have no shape lock. Alone, the lock changes at runtime: 1:1 for analog and 2.2:1 for digital or the date, each taller with Words, and analog taller still in Set the clock. Practice shows with Analog and Digital or Words. Read the clock needs Digital. It hides the digital time until it's tapped. Set the clock shows a time at a Level, from Hours to Any minute, in the digital time or Words, and students drag the hands to it. The hands drag as Choose the time's do, and stay where students left them for each New time. A match turns the time green, with a ✓ and a chime while Sound is on. Under Teacher, Choose the time sets a time with geared hands or ▲ and ▼. In Set the clock, its ▲ and ▼ set the time to match, and it's greyed without Digital. The set time is saved as content. Follow timers shades the face to the teacher's mark, or to the end of the running timer that ends soonest, from the board's `timers` event. It's greyed in Set the clock. Only the settings are saved for Read the clock and Set the clock. |
| **Notes** | Text that grows to fill the note, tappable web links, colors and the Chalkboard and Whiteboard themes with bundled hand-drawn fonts, live text sync that keeps the cursor |
| **To Do** | A class list. Each row has a box, an emoji, and a name, sized together by one factor from the board's width (`board` in the window's info), so a list looks the same on every screen. It starts empty. Names type in place, and Enter adds the next item. A long name wraps between words. A word too wide for its line makes the text just small enough to keep it whole. A link, a web address, or an email breaks in its own row instead, and the rest keep their size. So does a word too wide even at 10 px. Every item always shows: a new item, or Unlock, keeps the text's size and grows the window down (`setSize` with `inPlace`). A name typed onto another line grows the window once typing pauses. The text shrinks only when the window can't grow or the teacher makes it smaller. The list scrolls only past 10 px text. Pasted lines become items, each with its own emoji, up to 60. A tap on the box checks it in the board's accent, with a white or dark ✓, whichever reads better. A checked item keeps its place. Checking the last one shows a 🎉 for about a second, with none when Reduce motion is on. An item's emoji follows its name once typing pauses (`suggestEmoji`), and the shared Symbol Picker opens with the item's name in its search (`pickEmoji` with `search`). ⋯ on every item opens Move up, Move down, Remove emoji, and Delete, and a drag on it moves the item. Numbers puts 1, 2, 3 before the boxes. Title, Numbers, and Emoji symbols are kept in config. Uncheck all and Clear checked… are in its menu, and Clear checked… asks first. Follow Task Timer is in its menu while a Task Timer has an activity (`schedule`). The list becomes that schedule, and each activity is checked as it ends. With several Task Timers, it follows the one that's running. A tap still checks a box. With a list already there, a new To Do opens and follows, and the list never changes. Turned off, the items and their checks stay. On a board locked with Widgets still work, students can check the box and nothing else. Board history lists its items' names. Clear of `corners` |
| **Picker** | A list kept as *content*, often student names, so templates never include it. Called Name Picker until December 2026. Its id is still `name-picker`, so older boards open as they were. Seven styles, each in its own file: Big name, Spinning wheel, Spotlight, Lotto, Versus, Groups, and Bracket. One to six at a time, under Picks at a time in the window menu, and kept by templates. Versus picks two students to face off, with a drumroll and one of five VS looks. Groups puts the class into 2 to 11 random groups. Bracket draws the class into a tournament, and a tap moves each winner on. Before the first match, drag a name onto another to swap them. The pick, the groups, and the bracket are drawn and saved before the show, so every open copy lands on the same names. Absent… marks who’s out today, and picks, groups, and brackets leave them out until tomorrow |
| **First/Then** | Picture-card schedule for students: two big cards, each a picture and a name sized for the back row. One tap marks a card done, with a check on its faded picture. Then waits for First, and a tap on it too soon points to First. At All done, a tap on First asks before it starts over. A pencil on each card opens a card picker with both cards on top, from the picture cards it shares with the Task Timer (`widgets/cards.js`). A pick for First moves on to Then. In the picker for Then, Choices lets the teacher tick 2 or 3 cards. Then shows their small pictures until the student taps it and picks one from the choices across the window, under a lit THEN band. Start over and Clear each day open the choice again, and a locked board's Widgets still work lets the student choose. Recent is its first tab, the last 10 cards the window used. My cards comes next, with up to 12 of the teacher's own cards. New card comes first in Recent, My cards, and All. A card's picture follows its name as it's typed (`suggestEmoji`): one of the teacher's own images with that name, or an emoji. A tap on it opens the board's Symbol Picker (`pickEmoji`), and what's picked there stays. An image pasted or dropped on the card goes there too, to get its name. Each card can be renamed, given a new picture, or deleted, which asks first. A photo from before 2026.12.25-3 moves to the teacher's own images when its window opens. The cards are kept as content, never in a template or a pin. Pin… says so, and Board history keeps a version first. Three pairs at first. Save this pair keeps the two cards as a pair, up to 10, and Remove this pair takes them off. A pair sets both cards in one tap. Undo, the last 20 changes, kept as content with Recent and the pairs. Clear each day, by the device's date. The board's accent, light and dark. A chime made with Web Audio, on at first. Sound, Clear each day, and Show pencils kept in config, so a template keeps them and never the cards or pairs. Status in the title bar. The picker raises the window's minimum size while it's open (`setMinSize`). Clear of the board's corner buttons when it fills the board (`corners`). Moves from inside, except while the picker is open (`setDragFromContent`). Nothing moves on its own |
| **Zones** | Check-ins kept as *content*, so templates never carry them. A tap counts when the finger lifts, so two students tapping at once both count. One chime for every zone. "−" and Undo, the last 20 changes. Clear each day, by the device's date. A face beside each feeling word, and an Ideas view with a breathing circle. The four zones sit in one row once the window is about 830 px wide and wider than it is tall, and always when it fills a board at least 850 × 480 px. The cards keep clear of the board's own buttons |
| **This or That** | A two-choice class vote. Votes kept as *content* with the question and words they were cast for, so Board Sync keeps them together. Config keeps a copy of them. A template keeps the ready-made pair and the colors, and leaves out the question, the words, and the votes. A tap counts when the finger lifts, so two students tapping at once both count. Show votes off hides the counts, and turning it back on counts them up together. A 2-second hold on a card opens Edit on the cards themselves. A new word starts its card at 0, and the old word brings its votes back. Twelve ready-made pairs in Ideas, each in the window's language until edited. The shared Symbol Picker (`pickEmoji`) and emoji for a typed word (`suggestEmoji`). Undo, the last 20 changes. A whole Edit visit is one, colors and all. Four color pairs, as squares between the cards in Edit. Edit and Ideas raise the window's minimum size while open (`setMinSize`). See [This or That](#this-or-that) |
| **Carrots** | A class goal, played one tap at a time, in 67 modes. Each mode is a file of its own (`modes/<key>.js`), with its picture (`pics/<key>.webp`) and its line in `list.js`, and loads only when it plays. The steps are kept as *content*, and so is what a mode keeps between rounds, such as Egg hatch's shelf. Every mode's goal, finish line, and options are settings, so each one remembers its own. What a teacher typed never goes in a template. Its two screens are edits, so Live sync keeps the class's window as it was until Start. `preview.html` plays the mode beside them, in silence, and saves nothing. Every device draws the same round from the same saved number. Only a tap makes a sound, and only where it's tapped. `node tests/run.js "Carrots mode: volcano"` tests one mode |
| **Chance** | Dice, Coin, or D20, from Use in its menu, as `mode` in config. No mode is Dice, so every Dice window opens as Chance. Dice and D20s are true 3D in WebGL 1 with no library, on a canvas when WebGL can't start or is lost. One context per window, released when hidden, closed, or in Coin mode. Nothing draws while still. A penny tosses straight up and down, with a landing sound made on the device. Results from `crypto.getRandomValues`. Every open copy lands on the saved result, and only the copy that threw plays the sound (`throwId`). Reduce motion dims and changes. Its title bar reads Chance · Coin (`setTitle`) |
| **Traffic Light** | Turns sideways in a window wider than tall, and keeps its shape in any window. Follow timers follows the board's Timers and Task Timers, from its `timers` event. A new time's up keeps it red for 30 seconds. Then it follows the running or paused one with the least time left. With none, it stays red until that one starts again or is reset, or the next morning. One running on another page counts too. That color is worked out in every tab and never saved. Title status text |
| **Mini Browser** | A website in a window, with an address bar, Back, Forward, Refresh, and up to 60 bookmarks as tiles with each site's own icon. It opens `https` only, and never 21Board's own pages. *Zoom* makes the website bigger and moves it with a drag or a pinch. *Crop* cuts the window down to one part. After either, the website grows with the window. See [Mini Browser](#mini-browser) |
| **Noise Meter** | Developer mode only for now. How loud the room is, as a Level, a Face, or a Dial, against a goal. The one window that asks for the microphone (`permissions`), and only after Start. A tile shown only on a device with a microphone (`needs`). Settings only in its config, never a level. See [Noise Meter](#noise-meter) |
| **Player** | A YouTube, Google Drive, or Vimeo video, Google Slides, Docs, Sheets, Drawings, or Forms, from its link, a picture, a PDF, or a video file. *Paste link* reads a copied link or picture. *Select file…* opens a picture, a PDF, or an MP4, WebM, or MOV video. Icons under each button name what it takes. Where the browser won't read the clipboard, a link box takes *Paste link*'s place. Slides fill the window at 16:9, with Google's toolbar under them at first. A finger can tap its ‹ and ›. The window grows by the toolbar's height, so no black bars show. The board keeps its handles off the toolbar (`setBottomBar`). Show slide toolbar, Auto-advance, Loop slides, and Seconds per slide are in its menu. Switching pages starts the slides over. A link pasted or dropped on the board opens one too. The board reads it with the widget's own `video-links.js`. YouTube, Google Drive, and Vimeo see what they would on their own sites: the video, the device, and any account signed in. YouTube and Vimeo also see the board's address. Google sees what it would on its own site: the slides, the device, and any account signed in. It doesn't see the board's address. Controls in the window menu, since nothing may cover the player. *Show captions*, first in its menu, asks YouTube and Vimeo for captions in the window's language. It's on at first, and a new Player takes the last choice. A History of the last 5 videos or slides, kept in the content and titled by YouTube's and Vimeo's oEmbed without cookies. Clear of the board's corner buttons when it fills the board (`corners`). Never under 200 × 200 px on screen with a video or slides (`zoom`). A message when offline. A picture opened, pasted, or dropped on the board or the window: PNG, JPEG, GIF, WebP, or AVIF, animations too. An SVG is drawn as a picture, so nothing in it runs. Kept in the window's content, never in History. A still over 1 MB or 3840 px is redrawn as a WebP, 2560 px at most. An animation is kept as it is, up to 5 MB. The window takes the picture's shape. *Whole picture* or *Crop to fill* in its menu. Board history keeps each picture once. A saved Picture window opens as a Player with its picture. A video file plays from where it is. It's never copied. The window saves only its name, size, and shape. On Chromebooks, Chrome, and Edge, an installed 21Board keeps the file's handle on this device, so it plays again after a reload. Chrome may ask first. Elsewhere, or on another device, the window asks for the file again. A video file dropped on the window plays too. *Start over* and *Loop video* in its menu. A PDF shows one page at a time, with ‹, the page count, and › under it. A swipe, the wheel, or the arrow keys turn pages too, and a pinch zooms in. *Back to page 1*, *Whole page*, *Fit width*, and *Show page toolbar* in its menu. The page syncs. A PDF up to 10 MB is kept in the window's content, as a picture is. A bigger one opens like a video file: it shows from where it is, and stays on this device. PDF.js draws the page from 21Board's own address, never inverted in dark mode. It runs no scripts in a PDF and opens none of its links. The window menu's History never lists a PDF. A Doc, Sheet, Drawing, or Form shows from its link in Google's own view, at 720 × 540, on the window's color. So does any other Drive file, on black. Links inside them don't open. *Text size* makes them 150% or 200%. *Refresh file* loads edits. On Windows and Mac, a Google link file such as a `.gdoc`, dropped or chosen, opens as its link. Only its file id is read |
| **Calculator** | Its math in one engine, `calc-engine.js`, with its own Node tests. Every menu setting kept in the window's config. The window widens for History, grows for Advanced keys, and gives the room back (`setSize`). The canvas sits beside the keys or above them, and History beside them or across the top, whichever makes the keys bigger. See [Calculator](#calculator) |
| **Weather** | Forecast and air quality from Open-Meteo, and the weather right now, watches, and warnings from the National Weather Service, with plain `fetch()`. They see the place, the device's Internet address, and the board's address. No cookies. Each part asks on its own clock, only while the window shows, and never on a timer from 8 PM to 6 AM. Sun, moon, and school days worked out on the device. Four layouts by the window's size. Every menu setting and the place kept in the window's config. The 7 days and what to wear from the last forecast kept as content, saved only when they'd look different, and shown offline (`clash: 'later'`). See [Weather](#weather) |
| **21Sketch** | The district's drawing app, live from sketchapp.ccsd21.org: a window that points to another site (`external`), one window only (`single`). See [District apps](#district-apps) |
| **21DocCam** | The district's document camera, live from doccamapp.ccsd21.org: the one window allowed the camera |
| **SDK Playground** | Developer mode only. Run any SDK call with your own values and copy its code. Watch the window's state, the palette, and every event. Pick emoji tries the shared Symbol Picker. The emoji follows a typed name |

---

## Adding a widget

1. Copy `widgets/_template/` to `widgets/<id>/` and build it (see **[docs/WIDGET-SDK.md](docs/WIDGET-SDK.md)**).
   Every word its window shows goes in its words table, in English, Spanish, Russian, and Ukrainian. Run
   `node tools/words.js` to check it.
2. Add an entry to `widgets/registry.js` listing every file it needs, and `languages: ['en', 'es', 'ru', 'uk']`.
3. Change `VERSION` in `sw.js` and run `node tools/release.js`. See [Deploying](#deploying).

To try a widget, open its file in a browser. It appears in the **dev window**: a real 21Board window with its title
bar, resize handles, menu, and Settings, plus panels for its saved data, its messages, and common problems. This works
in AI tools' previews too, such as Gemini Canvas, and in `sdk/lab.html`, where you paste the HTML. To have an AI
tool write a widget, start with the prompt in [docs/AI-PROMPT.md](docs/AI-PROMPT.md). See
[docs/WIDGET-SDK.md, "Testing a widget"](docs/WIDGET-SDK.md#testing-a-widget).

To try a widget file in your own board, go to Settings → Advanced → Developer mode → *Test a widget* → **Upload
file…**. A test widget can't reach your boards' data. It stays on this device only, never in exports, Board
history, or the Google Drive folder, and it works offline. Upload it again to see an edit. If one freezes 21Board,
add `?nodev` to the end of 21Board's address. No test widget starts, and you can remove it in Settings. See
[docs/WIDGET-SDK.md, "Inside 21Board"](docs/WIDGET-SDK.md#inside-21board).

---

## How your work is stored

See **[docs/DATA-FORMAT.md](docs/DATA-FORMAT.md)**. In short, one IndexedDB object store holds small JSON records:
the settings, the board, and for every widget window an instance record with its position, size, and whether it's open,
plus its content and its config. Each window of a widget has its own instance number and data. Windows of a pin share
the pin's. *Recently unpinned* stays on this device. It's never exported or synced. A picture added to the Symbol
Picker is kept the way a pin is, 512 × 512 at most, and a window that uses one keeps its own copy. Other open copies of
21Board hear of every change and re-read only what changed.

A Player keeps its picture, or a PDF up to 10 MB, in its content. A video file, or a bigger PDF, stays where it is on
the device. The window saves only its name and size. A Google file's window saves its link, never the file.

When a device runs low on space, the browser can clear a site's storage unless it has granted *persistent storage*.
No page can force that. 21Board asks each time it starts and again later, and the browser decides. Chrome and Edge
weigh signals such as whether the app is **installed**, so installing 21Board, or force-installing it on managed
devices, is the surest way to get it. Safari may delete data from sites not visited in 7 days unless they're on the
Home Screen or Dock. While storage isn't protected, Settings says so and 21Board reminds teachers to back up, at
most every 3 days. **Regular exports are still the real backup.**

### The installed app

Installed, 21Board opens in its own window and **opens maximized**. The window fills the screen as 21Board starts.
On a Chromebook with Chrome 155 or later, the first tap then maximizes it for real. Other computers get this in a
later Chrome. The first time, Chrome asks whether boardapp.ccsd21.org may *Manage windows on all your displays*, and
remembers the answer. With *Block*, or an older Chrome, the window still fills the screen. This happens each time
21Board starts, not when it updates or reloads. A window you resize or move stays as you left it. Not in a browser
tab or kiosk mode.

**For IT:** a Chrome policy grants the permission ahead of time, so Chrome never asks. See
[Chrome policies](docs/CHROME-POLICIES.md). Where it's blocked, or Chrome doesn't offer it yet, the window just fills
the screen.

### If the board can't be opened or saved

- **The board can't be opened.** If the device's storage doesn't answer or can't be read, or 21Board fails to start,
  21Board says so and offers *Try again*. It never shows an empty board instead. Nothing is saved until the stored
  board is read, so an empty board never replaces one that failed to open. *Use 21Board without saving* gives an
  empty board for the lesson, kept until 21Board closes. Board history still works there, so you can bring back an
  earlier version and export it, and *Erase* only empties the board on screen. If one record can't be read, usually
  a big one such as the background photo, the rest of the board opens and a message says what's missing.
- **A save fails,** such as when the device is full. The change stays on the board, and 21Board tries again with the
  next change, after 5 seconds, then every 30. Until everything is saved, a **Not saved** note stays above the ▦
  buttons. Tap it for the reason, *Try again now*, and *Export a backup*. Settings says the same at the top. When the
  device is out of space, 21Board first makes a little room in [Board history](#board-history) and tries
  again. A record that doesn't fit, such as a very long note or the photo, doesn't hold back the other changes.
  *Export a backup* works from what's on screen, so it doesn't need the device's storage.
- **The device loses what was saved while 21Board is open.** Chrome can throw storage away after the disk fills up.
  21Board notices and writes the whole board back. Until that works, **Not saved** stays on. If it happens while
  21Board is closed, the board starts empty. Board history's copies in the Google Drive folder, and exported
  backups, bring it back.
- **The browser blocks storage,** as some private windows do, or with site data turned off. The board works for that
  session, **Not saved** stays on, and Export still saves a backup file.

---

## 21Board apps

21Timer, Weather, Calculator, Picker, and Carrots also open as apps of their own, without the board. Each is one widget
in its own window.

| App | Address |
| --- | --- |
| 21Timer | `https://boardapp.ccsd21.org/widgets/timer/app/` |
| Weather | `https://boardapp.ccsd21.org/widgets/weather/app/` |
| Calculator | `https://boardapp.ccsd21.org/widgets/calculator/app/` |
| Picker | `https://boardapp.ccsd21.org/widgets/name-picker/app/` |
| Carrots | `https://boardapp.ccsd21.org/widgets/carrots/app/` |

**For IT.** Picker keeps Name Picker's address and app id, so an installed copy keeps working. Chrome may ask once
before it shows the new name.

- **Install.** Open the address in Chrome. Tap the app's name ⌄, then **Settings**, then **Install**. On an iPad, open it
  in Safari, tap Share, then **Add to Home Screen**.
- **Its name ⌄.** On a Chromebook or a computer, it sits in the window's own title bar. Chrome first opens an
  installed app with Chrome's title bar, so the name ⌄ starts as a small tab at the top. One tap on Chrome's Hide
  title bar arrow puts it in the title bar. An iPad, a panel in full screen, and a browser tab have no title bar. There
  21Timer, Weather, and Picker show the small tab. The Calculator and Carrots show a slim strip above, so nothing covers
  Hide the answer.
- **The list.** The name ⌄ opens the widget's first rows, **Mini window** where it helps, and **Settings**. For
  21Timer that's Undo, Subtract one minute, End time, and Warning. Some choices keep it open. With nothing else to
  list, it opens Settings.
- **Settings** turns the window over to every other setting, then Language and Theme. All in one column. **Install**
  shows there while Chrome offers it, and **Update** when a new version is ready. **Reset…** is at the bottom. **Done**
  turns it back. It turns back by itself after 30 seconds untouched.
- **Mini window** keeps 21Timer on top of every other window, in Chrome on Chromebooks and computers. **Show here**
  brings it back.
- **Its own work.** Each window keeps its work on this device, apart from your board, Board Sync, the copy in Chrome,
  Board history, and backups. **Reset…** clears it. The board's *Erase everything* doesn't.
- **Offline.** Once 21Board or any app has opened online, every app opens offline too.
- **Phones and iPads.** The name ⌄, the list, and Settings stay clear of notches, cameras, and rounded corners. A Home
  Screen app also stays clear of the top and bottom edges, as the board does. It keeps its own storage and offline copy,
  so open it once online after you add it.

**For IT:**

- Force-install an app by its address. See [Chrome policies](docs/CHROME-POLICIES.md).
- **21Timer replaces the old 21Timer**, in this order. Once 21Timer 2.0 takes the 21Timer tile off the board, point
  timerapp.ccsd21.org at `https://boardapp.ccsd21.org/widgets/timer/app/` with a 301 redirect, where its host or DNS
  can set one. A GitHub Pages site can't, so then the old 21Timer's last update sends teachers on, in its own repo.
  The old app's installs and saved settings stay with the old address, so swap the installed app in the Admin console.
- The [21Board menus](https://docs.google.com/spreadsheets/d/1S3jnZvJCcuEJ8bLR4BzVJM5ZQqXHWxSY80CxXWJvmQ4/edit) Sheet's
  App menu column picks each app's first rows. The registry's `first` follows it. It may name actions, on/off rows,
  number rows, and choices. A group's heading comes with its rows. The Sheet's Keeps menu open column says which rows
  keep a menu open, in an app and on the board.
- `?menu=tab` or `?menu=strip` on an app's address tries the other one. It's never saved.
- An app works offline once this version has taken over the device.

---

## Board Sync

Build the board on your laptop and show it on the smartboard. Every page stays the same on every device, by itself.
Pins and what's in them reach every device, with or without a window open. A switch to another folder's board brings
every pin. The old folder keeps its own copy, and from then on the two are separate.
Board Sync never talks to Google itself. ChromeOS already keeps **Google Drive › My Drive** the same on every
Chromebook you sign in to, and 21Board keeps its files in a folder there that you choose.

**Set it up once on each device,** laptop and smartboard: Settings → **Board Sync** → *Set up…*. Set-up walks you
through it, one step at a time, with a picture beside each step.

1. **Do you already have a 21Board folder?** On your first device, tap *Make a 21Board folder*. On your other
   devices, or for a co-teacher's folder, tap *Already have a folder*.
2. **Your folder.** *Choose folder…* opens Chrome's folder window, and the step shows what to do there. Go to
   **Google Drive › My Drive**. Open your **21Board** folder, or tap *New folder*, name it **21Board**, and open
   it. Tap *Open*, then *Allow*. For a co-teacher's folder, add a shortcut to it in My Drive first.
3. **This device's name**, on the last step.

*Back* goes back a step. × in the corner closes set-up. On the last step it keeps the name, as *Done* does. It's
dimmed while Chrome's window is open or the folder links. Escape goes back a step, or closes set-up on the first
and last steps. Close Chrome's window or skip *Allow*, and the step says "No folder yet."

21Board catches the usual slips, each as a step with *Back*. Pick My Drive itself, and it offers to make a 21Board
folder or use the one there. Pick the *Board history* or *Photos* folder inside, and it points to the folder around
it. Pick a folder holding two 21Board folders, such as `21Board` and `21Board (1)` made by two devices at once, and it
asks which.

**The last step** says what linking did, then asks for **This device’s name**. 21Board fills in a guess and presses
its button: *Smartboard* on a 16:9 screen 3,000 pixels wide or more, such as a 4K smartboard, otherwise *Laptop*.
The picture shows this device. Tap *Laptop*, *Smartboard*, or *Desktop* for *the laptop*, *the smartboard*, or *the
desktop*, or type your own, such as "Room 14 smartboard". The button that matches the name is selected. Your other
devices use the name, as in "Updated from the laptop." If another device in the folder already has that name, the
step says so. *Done*, Enter, Escape, or × all keep the name in the field. An empty field keeps the old name. This
device's file in the folder takes the new name the next time it's written. On a touch screen, tap the field to
bring up the keyboard. You can change the name later in Settings → Board Sync.

**For IT:** the guess reads the screen's width in device pixels and its shape, so ChromeOS display scaling doesn't
change it.

**What happens when you link a folder.** The last step says which of these happened, and, once boards are joined,
ends with "Changes show up on your other devices in about a minute."

- **An empty folder:** this device's board goes there at once, with its theme, accent color, and default widget
  language. A device with only its untouched first page, "Page 1", writes nothing yet, and takes the board from your
  other device. On a new board, a Size, shape, or background chosen on the welcome doesn't count as a change. If two
  or three devices set up the same folder before Google Drive has carried one's file to the others, a theme, accent
  color, or default widget language chosen on any of them wins on all. The defaults never replace a choice.
- **A folder with a board, on a device that has never synced:** this device shows the board, in its theme, accent
  color, and default widget language. This device's own pages go after the board's: "This device’s 2
  pages were added at the end." A page both have, from the same import, keeps the folder's values, and this device's
  different content stays beside it as a copy. This device's own theme, accent color, and default widget language
  don't count as a change, so they never replace the board's.
- **A folder with another board,** after *Change…* to another class's folder, or after *Unlink* and linking a different
  folder: this device switches to that board, and to its theme, accent color, and default widget language.
  Its own pages stay in the other folder, and under Board history › Deleted pages for 30 days. Two boards are never
  combined. Before it leaves, *Change…* writes this device's file once more, with the work done here since its last
  write and a note that it left, as *Unlink* does. So the devices still on that folder get the work and stop listing
  this one. When both folders have the same name, the last step says "…the “21Board” folder this device used before".
  Switching back within 20 seconds, while Undo for the pages it left is still offered, waits until that Undo is gone, so
  those pages come back with the work this device's file there holds.
- **The same folder again,** after *Unlink*, or after the folder was renamed or moved: it carries on. Changes made
  here while unlinked join the board, a theme, accent color, or default widget language too. If another device chose one since,
  the later choice wins. Nothing is deleted anywhere because of how this device looked while it wasn't syncing.
- **Google Drive still bringing the folder or its files:** it links anyway. Nothing is merged or written until the
  files can be read, up to 10 minutes, so a slow Drive can never combine two boards. A theme, accent color, or
  default widget language chosen here meanwhile is replaced by the board's when it arrives, as on any device that
  hasn't synced with the folder yet. Choose it again once the board is here.

**Then it just syncs.** This device writes its file a few seconds after you change something, at most every 20
seconds while changes keep coming, and at once when 21Board is hidden or the lid closes. While 21Board is in front,
it looks for the other devices' files every 5 seconds and merges what changed. A look that finds nothing new does
nothing more. Nothing is read, written, or redrawn until a file changes, or something held back, such as a window
being typed in, is due again.

- **Part by part:** a page's name, background, size, place, and photo merge separately, and so do each window's
  place, whether it's open, its content, its settings, and its language. A window moved on the laptop and typed in on
  the smartboard keeps both changes. Changes to different windows never clash. A window's language takes the later
  change, and never brings back a deleted window or page.
- **The same content changed on both,** such as two edits to one note: both are kept. The later one stays in the
  window, and the other appears beside it as a labeled copy, "Copy · 9:41 AM". For the Timer, Stopwatch, Clock, Chance,
  Traffic Light, Player, Calculator, and Weather, the later one wins. For the Player that includes
  its History, so a video added on the other device meanwhile drops out, and Board history keeps it. For Mini Browser,
  the website opened later wins, and the bookmarks from both stay. One deleted meanwhile may come back. Anything else
  changed on both, such as a window moved on both, takes the later change, and Board history keeps a version from
  before it.
- **Deleting** a page or window on any device deletes it everywhere, with Undo and Board history. An edit on a
  device that hadn't seen the deletion yet brings it back, so no one's work disappears unseen. A page brought back
  on one device, by its Undo or Board history › Deleted pages › *Bring back*, comes back on the others, which say
  so: "“Math” was brought back on the smartboard."
- **Never under your hands:** nothing moves while you drag, while a menu or dialog is open, or in a window being
  typed in. The change lands a moment later. A window menu left open for a minute closes.
- **The page shown** says "Updated from the laptop." with Undo. A new message comes at most once a minute, and the
  one showing updates in place. Other pages change quietly, and say so once when you next go to them, with when they
  changed there. **Undo** puts the page back on every device. While the board is locked, merges still apply, since
  Lock is for hands on this screen and your own changes from another device still count. They come without Undo, and
  locking takes away an Undo already shown. A clash where your text stayed in the window says so without Undo,
  because the other device kept its own version as the copy. Several pages deleted at once on another device make
  one message, "3 pages were deleted on the laptop.", with one Undo that leaves you on the page you're on.
- **Theme, accent color, and default widget language belong to the board.** The latest choice, made on any device,
  shows on all of them at once, in every tab, even while the board is locked. Set the laptop to Dark and the smartboard
  turns dark. If Settings is open, it shows the new choice in place without being redrawn. The device that shows the change says who
  made it, in one message: "The laptop changed the theme to Dark and the accent color to Green.", "The laptop changed
  the accent color to a custom one.", or "The laptop changed the default widget language to Español." There's no Undo, since changing it back in Settings is one tap, and syncs.
  Reduce motion syncs the same way, with no message.
  Auto stays Auto everywhere, so each device follows its own light or dark setting. A device that only ever had the
  defaults, or the folder's, never replaces another's choice. A choice made while unlinked counts when the same folder
  is linked again, and of two made apart, the later wins on every device. Board history never changes them, and neither
  does Undo on an "Updated from…" message. A device on 2026.11.28-1 or earlier keeps its own text style. It shares it only with your other devices on those
  releases. A device on a release before 2026.11.18-2 shows Blue
  for a custom accent color until it updates. The page shown, Lock, Stay awake, the clock, the screen shade, and the
  Widget Picker's corners stay on each device. Settings says "On all your devices." beside Theme, Accent color, Default
  widget language, and Reduce motion, "This device only." beside Stay awake, the clock, and the screen shade, and "This
  page, on all your devices." beside the page's own settings.

**Settings → Board Sync** has three rows:

- **Synced through “21Board”** says how syncing is going, with *Change…* and *Unlink*. For example: "Up to date.
  This device’s latest changes went to your folder at 9:42 AM. Shared with the smartboard. Last change at 9:40 AM."
  It says "Not synced. …" while changes made here can't reach the folder. Once the only other device has left the
  folder, it says which one, and when.
- **This device’s name** shows on your other devices and in this device's file name.
- **Keep history copies in the folder.**

"Syncing…" shows after the folder's name while changes made here are on their way. It also shows for a moment after
a change from another device arrives, while this device rewrites its own file, which holds the whole board. It sits
on the title line, never the line below, so the rows under Board Sync stay put as changes come and go. Its space is
kept while it's hidden, and a long folder name ends in "…". Only a new day moves the rows, once: times from the day
before read "on Nov 16 at 3:00 PM" until the day's first change. The status line and "Syncing…" update in place, so
Settings isn't redrawn under a screen reader or a name being typed, and "Syncing…" isn't announced each time.
Settings also isn't redrawn for changes it doesn't show, such as a deleted page gone for good or a Board history
copy written to the folder.

**What's in the folder:**

- **One file per device**, named after it: `21Board (laptop) [k3j9].21board`. Each holds the whole board as that
  device has it. Import opens it, with its pictures from Photos. No file ever has two writers, so Google Drive can't
  drop one of two saves made seconds apart. A laptop closed overnight still brings the evening's work to the
  smartboard in the morning.
- **Photos:** one copy of each background photo, each picture or PDF in a window, and each picture added to the Symbol
  Picker, named by its content. Device files and Board history copies only name them. Each picture uploads once. A
  picture can arrive after the board. Until it does, the page keeps its photo and the window keeps what it shows. A new
  window waits for its picture. A PDF over 10 MB never goes to Photos. It stays on the device that opened it, and the
  others ask for the file. After 10 minutes, Settings says the picture is still arriving. Pictures no file names any
  more are deleted after about a week. 21Board also reads a second `Photos (1)` or `Board history (1)` folder if Google
  Drive makes one.
- **Board history:** copies of this device's own changes, about one an hour.
- **About this folder.txt** explains what's in the folder.
- A file that is half-delivered, mixes old and new bytes, or is older than one already merged is never merged. The
  status says when one has been arriving for a while. When a file in the folder comes from a newer 21Board, this
  device shows **Update 21Board** on the board, with an Update button once the update has downloaded. It merges
  nothing from that file until it updates. A folder holding only such a file doesn't get this device's board
  meanwhile, so two boards are never combined. A device on 2026.11.18-14 or earlier shows **Update 21Board** once a
  device in the folder has 2026.11.18-15. A device on 2026.11.29-4 or earlier shows **Update 21Board** once the board
  in the folder has a pin. A device on 2026.12.25-1 or earlier shows it once the board has a picture
  added to the Symbol Picker. Until it updates, it takes nothing from the newer devices. Its own changes still reach
  them. What it types in a window pinned elsewhere shows there as a copy beside it.

**Unlink**, in Settings → Board Sync, writes this device's file once more to say it left, then stops. The board
stays here, and linking the same folder again carries on. The other devices delete an unlinked device's file two
months later, so a laptop put away for the summer still has its file in September. **Erase everything** leaves the
same note in its file, and this device forgets the folder.

A page deleted just before *Change…*, *Unlink*, or *Erase everything*, while its Undo is still offered, is deleted on
the devices still on that folder too. What its Undo does afterwards:

- **After *Change…*,** it brings the page back into the new folder's board. Tapped while *Change…* is still
  switching, it waits until that board is here.
- **After *Unlink*,** it brings the page back here only. The other devices get it back once this device links the
  folder again: "“Math” was brought back on the laptop." If this device sets up another folder that has a board
  instead, it switches to that board, and the last step says that “Math” was deleted in the folder it left.
- **After *Erase everything*,** it can't be undone. Board history › Deleted pages on the other devices has it.

**If the board can't sync,** a small note stays above the ▦ button until it can:

- *Reconnect folder*: Chrome wants permission again. One tap.
- *Folder unavailable*: the folder can't be found. 21Board keeps looking.
- *Not synced*: this device's changes can't be written, because there's no room, the board is too big, or something
  went wrong. Tap it to see what to do. 21Board keeps trying.
- *Update 21Board*.

A folder you can only view still shows your other devices' changes. *Not synced* appears only once you change
something here.

Board Sync works in Chrome and Edge. Safari and Firefox keep Export and Import. Drive needs the Internet to carry
the files, which usually takes seconds to a minute. Chrome remembers the folder permission for an installed 21Board.
In a plain tab it may ask again after a restart, unless you choose *Allow on every visit*. The files can include
student names and class photos, so share the folder only with people who should see them. Every device must run a
release with this Board Sync, since an older one can't read the device files.

**For IT:** nothing to set up in the Google Admin console. Leave Google Drive and Chrome's file access on. No policy
can grant the permission ahead of time, so each teacher taps Allow once per device. Smartboards signed in with a room
account need the folder shared with that account. [Chrome policies](docs/CHROME-POLICIES.md) has the details.

**Before rollout, try it on a few real laptops and smartboards.** Check how quickly files arrive, that the folder
stays allowed after a reboot, how a file shows up before Drive has brought its content, and how DriveFS records a
file written again. If it records a deleted file plus a new one, instead of a new revision, each write leaves a
board in Drive's trash.

## Board in Chrome (experiment)

An experiment on the `labs` branch. It never reaches 21Board's production site.

With the labs **21Board Helper**, a Chrome extension IT installs, the board is kept in Chrome Sync. It opens on any
school Chromebook the teacher signs in to, with no set-up. The first device with a board puts it in Chrome. A new
device takes it with no taps, and the welcome says *Looking for your board…* meanwhile. A device that has pages of its
own gets *Your board from the laptop is ready* instead, and nothing changes until the teacher taps *Use the laptop’s
board* or *Add these pages*. Edits go both ways, as with Board Sync. Pictures stay on each device.

**Settings › Board in Chrome** shows when this device last saved to Chrome and the latest change from another one.
*Turn off* turns it off on every Chromebook, and each keeps its board. *Turn on* puts the board back from every
Chromebook. **Settings › About** names the Helper. While a copy is in Chrome, it says *Your work is stored only on
your devices and in your school Google account.* A device linked to a Drive folder keeps Board Sync and leaves Chrome
alone. *Erase everything* keeps the copy in Chrome, and Settings offers it back after.

A Chromebook that syncs only through Chrome names itself after the location IT set for it, its asset ID, or *the
Chromebook*. A name the teacher typed stays.

**For IT:**

- **Install:** force-install the Helper from a custom URL, with its ID and `https://<test host>/<base>/extension/update.xml`.
  `node tools/labs-helper.js` writes the Helper for one 21Board address. `extension/README.md` has the steps. The folder
  as committed is built for `board.example.org`, which is no real site, so build it for the test host first.
- **Install or pin 21Board too,** so the Chromebook opens it at sign-in.
- **The narrow Helper:** `--parts chrome` gives Board in Chrome alone, with access to the board's address only.
- **Policy for extensions:**
  ```json
  { "boardInChrome": { "Value": true }, "keepLinks": { "Value": true }, "frameSites": { "Value": [] } }
  ```
  | Key | What it does | Default |
  | --- | --- | --- |
  | `boardInChrome` | Board in Chrome. False pauses it: nothing is read or written, and boards stay on every device. | On |
  | `clearBoardInChrome` | True deletes every copy in Chrome, and pauses Board in Chrome while it stays true. | Off |
  | `frameSites` | Sites that may open in 21Board's windows even when they refuse to be shown inside other sites. | None |
  | `keepLinks` | A link in a website window that would open a new tab opens in the same window. | On |
- **Pause it, never remove it.** Removing the Helper should delete every copy in Chrome. Try that on a real Chromebook
  before you count on it. To retire it, set `clearBoardInChrome` true, wait a day, then remove it.
- **Permissions:** `storage` and `enterprise.deviceAttributes` for Board in Chrome, `scripting` to reach a board open
  before the Helper arrived, `webNavigation` for the frame checks, `declarativeNetRequestWithHostAccess` for school
  sites, and every https site, since a window can show any site. No network of its own, no sign-in, and no Drive.
- **Only the Helper's background page reads the board.** Its scripts in websites can't.
- **School sites** act only in 21Board's own tabs. A listed site loses its frame and script protections there, also
  inside other sites a window shows. Sign-in pages, Drive, Docs, Clever, ClassLink, and `ccsd21.org` are never helped.
  Which sites get help is still open.
- **Chrome Sync** is a Core Service of Workspace for Education. Workspace data regions list Drive, not Chrome Sync.
  In the Admin console, under **Devices › Chrome › Settings › Users & browsers**, turn on **Chrome Sync**, and leave
  **Extensions** out of the sync types turned off (`SyncTypesListDisabled`).
- **Leave shared accounts out:** substitute, room, and test accounts stay out of the group.

## Live sync

Your board on two devices, with changes on both as you make them. Keep 21Board open on both. No folder needed, and it
works with Board Sync and Board in Chrome too.

**In real time.** A window moves and changes size on the other device as you drag it. A tap shows there right away, and a
note shows as you type. Take turns on either device. If both change the same window at the same moment, the later change
wins, and Board history keeps the other. A note typed on both at once keeps both versions.

**Edits wait for Done.** While you edit, the other device keeps the window as it was: Picker's names and Absent, This or
That, the Task Timer's activities, the Timer's keypad, First/Then's cards, the counts in Zones, a name in To Do,
a mark or colors in the Calendar, and Zoom, Crop, and Edit bookmarks in the Mini Browser. Changes made there to that
window wait too. If both changed it, the edit wins. An editor left alone for 5 minutes lets go.

**Pages turn together.** Go to a page on one device, and the other goes there too. It waits while someone there edits,
types, drags, or has a question open. As two devices go live, the one that just opened goes to the other's page.

**Videos play together.** Play, pause, jump, or change the speed on either device. YouTube, Vimeo, and video files work
on their own. Drive videos need the Helper. The smartboard has the sound. With no smartboard, it's the device where you
tapped play. If the browser there won't play sound until someone taps the screen, the other device has it.

**Files cross over.** A video file, or a PDF over 10 MB, goes straight to the other device and shows there too. It isn't
kept. After a reload, it crosses again. A PDF's page and zoom follow.

**Websites follow, with the [21Board Helper](helper/README.md) on both devices.** In Mini Browser, scrolls, taps, drags,
keys, typing, videos, links, Back, Forward, Refresh, and Zoom show on both. In a Player, so do a Google file's scrolls
and taps, and a deck's slides. Without the Helper, the address, Refresh, and Zoom go over.

- **What you send goes once,** from the device where you tapped, such as a form, a post, or a point. Both show what the
  website says back.
- **Never sent to the other device:** passwords, sign-in names, card numbers, and anything on a sign-in page or the
  Helper's never list.
- **Each device has its own copy of the website.** One that knows who's signed in, or starts a new game each time, can
  look different on each. A Google Doc open to edit syncs itself through Google.
- **These don't follow:** menus that open when the mouse rests on them, writing in an editor with bold and lists, full
  screen, and downloads.

21Sketch and 21DocCam share only their window. A Timer or Task Timer rings on one device, the smartboard if there is
one.

**With Board Sync on,** two devices on the same folder go live by themselves, with no code. They come back by themselves
after a reload, a sleep, or a Wi-Fi drop. Going live takes one trip through Google Drive, about 10 seconds to a minute.
A short Wi-Fi drop heals in a few seconds. To connect an iPad, turn off the *Live sync* switch on the other device in
Settings, then use a code.

**Connect with a code:** on one device, Settings → **Live sync** → *Show code*. On the other, tap *Enter code*, type the
code, and tap *Connect*. A 4K smartboard that shows the code asks first: "Connect the laptop?" Tap *Allow*.

**The first time,** a blank board takes the other device's board. If only one has a board, that one is kept. If both
have one, the device that entered the code asks which to keep on both. The other is saved in Board history. A board
on Board Sync or in Chrome always stays, and a device that never synced adds its pages to it. Two devices on the same
Board Sync folder already share one board. Two that sync different boards can't connect, and the card says so.

**After that,** two devices that connected with a code remember each other. After a Wi-Fi drop, or a reload of the
device that entered the code, they reconnect by themselves. If the device that showed the code reloads, or they're apart
for 15 minutes, show and enter a code again. If either one moves to another board, live sync stops and says so. With
Board Sync on, live sync waits while Chrome asks to allow the folder again. *Stop* ends live sync, and both keep the
board as it is. *Forget* clears the remembered device. *Erase everything* clears it too.

A third device can't join while two are live. It sees "That device is already connected." Live sync isn't in kiosk
mode or the dev window. Pictures, background photos, and every picture added to the Symbol Picker come along.

**For IT:**

- **The matching service.** Live sync finds the other device through 21Cast's service at `wss://21cast.ccsd21.org:8443`
  (TCP 8443, TLS). It sees each device's IP address, the first half of the code, and the WebRTC set-up messages: network
  candidates, ports, and encryption fingerprints. It never sees the second half of the code, device names, the board, or
  pictures. It stores nothing but its logs: connection ids, IP addresses, codes, and the first 80 characters of a
  message it can't read. Each live device keeps one WebSocket open to it. If that drops, the boards stay live. A pair
  made with a code opens it again.
- **With Board Sync.** Each open device writes one small file to the Board Sync folder, `21Board live [<device
  id>].json`, about 600 bytes. It holds the device's name, a public key, whether it's open, and, while it waits for
  another device, one code for that device. Never the board. About one write an hour on a school day, none while
  live or alone, and 12 an hour at most. Board Sync doesn't run a round for it.
- **Codes and guesses.** A device tries a code only when another device wrote it for that device, and never the same
  code twice. Expect about 0.1 wrong codes per device a day, and 3 at most. For 80 devices behind one address, that's
  about 0.3% of the guesses the matching service allows a day.
- **Who can go live.** Only a device that can change the Board Sync folder. It can already change the board there.
  A device that can only view the folder can't go live, and one removed from the folder can't work out new keys.
- **The labs build.** List its origin in the matching service's `ALLOWED_ORIGINS`, or every device shows "Not live"
  with "Live sync works on the school network."
- **The data.** The board goes device to device over a WebRTC data channel, encrypted with DTLS. Both devices prove the
  second half of the code to each other with SPAKE2, bound to the DTLS fingerprints. Devices on one folder prove a key
  only the two of them can work out, also bound to the fingerprints. The matching service and the rest of the network
  can't read or join it. Nothing is stored online.
- **Network paths.** UDP between the two devices on the school network, on ports the browser picks. The Chrome
  policy `WebRtcUdpPortRange` sets the range, for sites that firewall UDP between networks. No STUN or TURN
  servers, and nothing over the Internet (`iceServers: []`, as in 21Cast). Chrome hides local IP addresses behind
  `.local` names resolved with mDNS (UDP 5353). Where mDNS doesn't cross from staff Wi-Fi to the panels' network,
  add `https://boardapp.ccsd21.org` to the Chrome policy `WebRtcLocalIpsAllowedUrls`. Where 21Cast connects a
  laptop to a panel, live sync does too.
- **What crosses besides the board.** Page turns, a video's place, a file from a Player, and what someone does in a
  website go the same way, on channels of their own. A device keeps none of it.
- **If a page CSP is ever added,** `connect-src` must list `wss://21cast.ccsd21.org:8443`. The service worker never
  sees WebSockets or WebRTC.

## Kiosk mode

For a ChromeOS kiosk app, where no one signs in, open 21Board with **`?kiosk=yes`**, such as
`https://boardapp.ccsd21.org/?kiosk=yes`.

- The Widget Picker has no Full screen, since a kiosk is always full screen. It ends with **Quit**, a red ✕ after
  the Settings gear. Quit asks first, waits until everything is saved, then closes the app with `window.close()`, as
  21Sketch does. On ChromeOS that ends the kiosk session. An auto-launched kiosk starts 21Board again, and one
  started from **Apps** goes back to the sign-in screen. A page can close itself only if it hasn't navigated. If it
  can't, Quit says so.
- Left out: Board Sync, since a kiosk has no Google account; Board in Chrome; Live sync; the install prompt; Developer
  mode; and backup reminders. No one is signed in to act on a reminder, and IT decides whether a kiosk keeps its data,
  in step 3 below. Settings says it's in kiosk mode.
- **Import and Export** stay. ChromeOS shows its Files dialog in kiosk sessions too, so files can be saved to and
  opened from the kiosk's own storage or a USB drive. Export always uses the Save dialog, since a plain download
  would land unseen in the kiosk's Downloads. Settings keeps **Back up now**, and *Erase everything* offers *Export
  a backup first*, as everywhere else. A backup on a USB drive is the only copy off the kiosk.
- A new kiosk board opens with the welcome's *Open an old board*, from a USB drive, and *Get started*.
- Links in Notes show as plain text, since a kiosk can't open new windows. For the same reason, the Widget Picker has
  no Help, the window menus of the [district apps](#district-apps) have no *Open in new tab*, the Player's has no
  *Open in …*, and Weather's has no *Forecast from Open-Meteo*.
- No one is signed in, so a Google Drive file, Google Slides, a Doc, a Sheet, or a Form shows only if it's shared with
  *Anyone with the link*, or published to the web. PDFs work as anywhere else.
- Everything else works as usual: widgets, saving on the device, Board history, and Undo. Widgets can check
  `Board21.context.kiosk`. Without the parameter, or with `?kiosk=no`, nothing changes.
- Updates arrive as everywhere else. A new version installs itself the next time the kiosk starts. The update
  messages and Settings → About have no *What’s new?*. See [Deploying](#deploying).

**Admin console setup.** It follows Google's documentation and Chromium's source, so try it on one device first.

1. Devices → Chrome → Apps & extensions → **Kiosks** → choose the organizational unit → Add → **Add by URL** →
   `https://boardapp.ccsd21.org/?kiosk=yes`, exactly, with no redirects. **Never change this URL.** The kiosk's
   saved boards belong to it and are deleted with it.
2. Optional: set **Auto-launch app** to 21Board. Otherwise it's started from **Apps** at the bottom left of the
   sign-in screen. Changes apply after the device restarts.
3. To keep the boards between sessions, this OU's Device settings → *User data* must not be "Erase all local user
   data", unless the kiosk account itself is set to keep its data.
4. Launch it the first time while online and leave it open for a minute, so its offline copy is complete. Leave the
   kiosk web app offline setting on, its default.
5. Set this OU's kiosk policies as [Chrome policies](docs/CHROME-POLICIES.md#kiosks) says. Optional: turn off
   pinch-to-zoom for touch panels.

Then check on a real device: Quit, both auto-launched and from Apps; Import and Export to the device and to USB;
typing on a touch-only panel; and that the board is still there after airplane mode and a restart.

## Calculator

A calculator for the front of the room. The problem fills a big canvas, as a textbook writes it. Its steps play one at
a time. The keys sit beside it, with ÷ × − + = down the right. In a tall or narrow window, the canvas moves above them.

**Desmos's math.** Teachers use Desmos, so the Calculator works problems out the same way. % means "% of", so 10% of
50 = 5. Where Desmos says "undefined", the Calculator says what went wrong, such as "Can't divide by 0". Another =
repeats the last step, so 5 + 5 = = = counts by 5s. A faint comma groups the digits, as in 1,234,567.

**The window menu.** Each window keeps its own settings.

- **Canvas:** the big problem and its steps. Off, a small display sits above the keys, as on a phone.
- **History:** your problems, one to a line, the newest at the bottom. Tap a line to change it, or its answer to use
  it.
- **Steps:** Next step, Back, and Show all, with each step's rule lit. A clicker's Page Down works too.
- **In words:** "2 plus 3 times 4 equals 14" under the problem.
- **Swap sides:** the panels change sides, for a teacher on the left of a flat panel.
- **Answers:** as decimals, as fractions, or with remainders. Decimals to start. With remainders, 17 ÷ 5 = 3 R 2, and
  any other answer is a decimal. ⇄ beside an answer switches that one.
- **Advanced keys:** a² aᵇ ⁿ√ ∛ π % a/b →. Off to start.
- **Desmos %:** under Advanced keys, while they're on. On, % means "% of", as in Desmos. Off, 50 + 10% = 55, as on
  iPhone. On to start.
- **Hide the answer:** the class predicts, then taps to see.
- **Clear history:** empties History.

Turning on History or the canvas widens the window, where the board has room. In a tall window, the canvas goes above
the keys, and History across the top. Advanced keys make the window taller. Turning them off gives the room back.

Keyboards work too. Type digits, + - * / ^ % ( ), and the point, then Enter or =. Type sqrt, pi, or ans as letters.

The manual, with the real Calculator to try, is in [docs/calculator-manual/](docs/calculator-manual/).

## Weather

The weather outside, for the front of the room. It opens on Wheeling, Illinois, with a sky that matches the weather.
The forecast and air quality come from Open-Meteo. The temperature right now comes from the National Weather
Service's nearest station, Chicago Executive Airport for Wheeling.

**What it shows.** The weather right now, the hourly forecast, the 7-day forecast, what to wear, sunrise and sunset,
the moon, wind, air quality, and watches and warnings. A small window shows only the weather right now. A bigger one
shows more. Tap a part to fill the window with it.

**What to wear** goes by what the temperature feels like from 8 AM to 3:30 PM. Before 2 PM on a school day it opens
on today. Otherwise it opens on the next school day. School days come from the district calendar, built in.

**The window menu.** Each window keeps its own place and settings, and so do templates.

- **Show:** Hourly forecast, 7-day forecast, What to wear, Sunrise and sunset, Moon, Wind, Air quality, and
  Watches. Hidden parts leave no gap. Warnings always show.
- **On a date…:** the weather on any day from Jan 1, 1940 to yesterday, compared with today.
- **Location…:** search for a town. Weather never asks where the device is.
- **Simple words:** one picture, one sentence, and the clothes, for K–2.
- **No motion:** a still sky. It's still too when Reduce motion is on.
- **Units:** °F and mph, or °C and km/h.
- **Forecast from Open-Meteo:** opens Open-Meteo's site. Not in kiosk mode.

**How often it asks.** Only while the window shows. The weather right now every 30 minutes, the forecast every hour,
air quality every 4 hours, and watches and warnings every 5 minutes. Nothing on a timer from 8 PM to 6 AM.

**Offline.** It tries for new weather first. If none comes, it says so and shows the 7 days and what to wear from the
last forecast it saved.

## Calendar

The school calendar, with the days that matter marked. Every word in it comes in English, Spanish, Russian, and
Ukrainian. Weeks start on Sunday. Week and Month write out each weekday when there's room.

**What it shows.** In the window menu, *Show* picks one view:

- **Day:** a tear-off page for today, with its marks, the day of school, and the countdown. A small window shows it on
  its own.
- **Week:** this week's days as tiles, each marked School or Home, with Yesterday, Today, and Tomorrow under them.
- **Month:** today filled in, past days dimmed, and each day's marks. A long name wraps. A run of days off gets one bar
  with its name.
- **Year:** January to December, each month on its own tile. Year grows the window while it shows, then gives the size
  back.
- **Written description:** sentences for the morning meeting. Tap a line to hide its answer.

**Taps.** A tap rings a day for the class and says how far away it is. Nothing is saved. A long press marks it: a ring
fills in about half a second, then the day's sheet opens. *Edit Calendar* marks one day after another. Tap *Done* when
you're finished. Marks are field trips, tests, birthdays, days with no school, and events. A birthday comes back
every year. While the board is locked, a tap still rings a day, and marking waits.

**CCSD21 dates** shows the district's days off and breaks, and the first and last day for grades 1–8, from its
Academic Calendar. *Edit Calendar › School year* sets another first or last day, such as kindergarten's. **School
dates** has no lists yet.

**Background** › *Month colors* gives each month a color of its own, behind Month view and on its Year tile.
*Change color…* opens the twelve colors below the calendar. Tap one to change the month’s color. Tap › for the next
month. In Year view, tap a month first. A new Calendar starts with Month colors, and so does one you never changed or
marked. Any other keeps *Off*.

**Count down to** counts to a break, a mark, the last day, or a day you choose. It counts school days, or every day.
**Day of school** shows "Day 64", tags every 10th day, and counts the day in tens and ones. **Dim previous days** is on
from the start.

**Import .ics file…** takes a file, pasted text, or a link. Imported dates stay apart from marks, in a lighter style.
A second file replaces the first. A window holds up to 5 links and 1,000 imported dates. Each link is read 90 seconds
after the window opens and every 6 hours while it shows, never on a timer from 8 PM to 6 AM. Times show on the Day view
only. An event of 24 hours or more shows on each of its days, with its time on the first. A private event says *Event*, and
its title is never saved. Notes, places, and guests are never read.

**For IT**

- A link's site sees the device's Internet address and the board's address, with no cookies. For a Google link, Google
  also sees the calendar's ID and the key. Nothing else leaves the device.
- Public Google Calendar links are read through Google's Calendar API with the key in `keys.json`. The key works only
  from `https://boardapp.ccsd21.org` and only for the Calendar API. Anyone can see it in the live site, as with any key
  a web page uses, so those limits are what protect it. It's never in the repo: `keys.example.json` shows its shape,
  `keys.json` is git-ignored, and `node tools/release.js` refuses a key in any tracked file. If it leaks, make a new
  key, upload a new `keys.json`, and delete the old key. No release is needed.
- Without `keys.json` (GitHub Pages, a test copy), a Google link asks for its downloaded `.ics` file.
- A link is saved with its window, so it travels with Board Sync, Board history, and exports. A link with a secret in
  its address travels too. 21Board refuses Google's secret addresses.
- CCSD21's school years are in `widgets/ccsd21.js`. The Calendar and Weather share it. 2027-28 is the district's
  proposed draft of Nov 10, 2026. Check it against the Board's final copy.
- `node tools/release.js` warns once the last school year ends in under 90 days. For 2027-28, that's late February
  2028.
- **How to add a school year:**
  1. Open `widgets/ccsd21.js`. Copy the last block below itself.
  2. Change `year`, `source`, `firstDay`, `lastDay`, `staffDays`, `off`, `halfDays`, and `eLearning` from the
     district's calendar, grades 1–8. Keep every holiday and day off, even after the last day. `staffDays` are the
     Institute Days before the first day. Weather counts them as no school. The Calendar leaves them out.
  3. A day off with a new name, such as `lunarNewYear`, needs a `ccsd.lunarNewYear` row in
     `widgets/calendar/words.js` in all four languages.
  4. Run `node tools/ccsd21.js`, and fix what it names. Compare the first day, the last day, and each day off with the
     district's calendar. Run `node tools/words.js`.
  5. Release it on the small-change path. Devices get it with the update.

  Keep old blocks. A look back at last year still shows its days off, and the tests use 2026-27.

## This or That

A quick class vote between two choices, such as Dogs or Cats. It opens ready: "Which pet is best?", 0 votes each.

**Voting.** Students tap a card. Each tap is one vote, and two students can tap at once. The bar shows who's ahead,
and the title bar shows all the votes. *Show votes* off hides the counts, and a tap shows a check mark. Turn it back
on to count up both cards together. *Show percentages* adds each card's share. *Pause voting* stops taps.

**Edit.** Hold a card for 2 seconds, or choose *Edit…*. Type the question and the words right on the cards, pick an
emoji, and fix a count with − and +. Tap a square between the cards to pick their colors. A new word starts its card at
0. Change it back and the votes come back. *Ideas* has 12 ready-made pairs, such as True or false and Fact or opinion.
One tap fills the question, the words, and the emoji, and sets both counts to 0. An idea's words follow the window's
language until you change them.

**Undo** takes back a vote, *Start over*, or a whole visit to Edit with its colors, the last 20 changes.

**Saved.** The votes, question, words, and emoji are the window's content. The colors and switches are its config. A
template keeps the colors, the switches, and which ready-made pair it was, and starts at 0. A locked board still takes
votes, and greys Undo, Start over, and Edit…. When one device edits the window while another takes votes, Board Sync
keeps both, one as a copy. Picking colors counts as an edit.

## Mini Browser

A window that shows a website.

**Two rules.** It opens only `https`, and never 21Board's own pages. One function decides (`address` in
`widgets/mini-browser/engine.js`), for a typed address, a bookmark, a saved or synced window, and an imported file. A
bookmark it refuses stays in the list and opens nothing. A website can still send its own frame to 21Board. Then
21Board, its widgets, and its apps don't start there, and the window closes the website and says so.

**Resizing.** A website is as wide as the window, and never laid out narrower than 1024. In a smaller window it's drawn
smaller. In a window under 520 wide, the address box turns into a round button, so the other buttons stay. It shows the
website's icon, or a globe when there's none. A tap opens the whole box to type in.

**Zoom and Crop.** Zoom has a slider, − and +, and a drag, a pinch, or the wheel moves the website. In Crop, the window's
edges turn black on a light board and white on a dark one, and the website holds still as they move. Afterwards the
window keeps its shape, and the website grows with it. *Reset crop* brings back the whole website and the window's size.
With *Show toolbar* off, the window grows to make room for Zoom's and Crop's own row. *Done* gives the room back.

**Pinned.** Every window of the pin shows the same crop. *Reset crop* gives only the window you tap its old size.

**What it can't do.** A page can't read another site. So the address bar shows the address opened here, and turns gray
once a link leads away. A link to a new tab does nothing. In Zoom, a drag can't scroll further down the website. Some
websites refuse to open in any window. `widgets/mini-browser/sites.js` lists the ones we know, and the window offers a new
tab. Others show the browser's gray page.

A website's pop-up messages never show, and a question it asks gets a no. It can't print. One with a search box can take
the keyboard as it opens. Tap the window you're typing in to take it back.

**With the 21Board Helper,** a Chrome extension IT installs, websites that refuse a window open too. The address, title,
and star follow the website, and new-tab links open in the window. Zoom scrolls it, and more sign-ins work. It's in
`helper/`, and [its README](helper/README.md) has the steps for IT. `widgets/mini-browser/helper.js` is this window's side.

**Saved:** the bookmarks, the website opened here, and its zoom or crop. Never where a link led. Templates leave them out.

**For IT**

- The website runs in a sandboxed frame with no pop-ups. With the Helper, it may open one to sign in. It can't reach
  21Board's page or saved boards.
- A CSP for `widgets/mini-browser/index.html` needs `frame-src https:` and `img-src https:`, for site icons. They come
  from each website itself, never from an icon service.
- Each website sees the device's Internet address, as in any browser. Filters must check pages inside pages, such as
  GoGuardian's *Filter Embedded Content*.
- With third-party cookies blocked, websites show signed out.

## Noise Meter

How loud the room is, for the class to see. It opens paused and listens only after **Start**. Records nothing.
One window at a time, even from a pin.

**Developer mode only for now.** It isn't ready for teachers yet. The Widget Picker lists it only in Developer mode,
with the DEV tag. A Noise Meter already on a board stays and works.

**What it shows.** *Look* has Level, a column that fills; Face, a ring with a face; and Dial, a needle. Each shows Just
right, Getting loud, or Too loud, in color, shape, and words. The level moves only once the room stays there, 2 seconds
to go up and 3 to come back. A short burst changes nothing. A small window shows a strip or just the shape.

**Goal.** Silent, Whisper, Partner voice, or Group voice. Whisper at first. Drag the goal's mark, or use the arrow
keys, for a goal of your own. Getting loud starts a little below the goal.

**Fans and vents.** Vents and humming lights count much less than voices. A fan or a projector that comes on counts at
first. After 15 steady seconds, it's part of the room's quiet.

**The room's quiet.** It learns the room while it listens. Start it while the class is quiet. If they're talking, it
catches up once they hush for 2 seconds.

**Set to room…** listens to the quiet room for 5 seconds and saves that quiet, so the next Start begins there. If the
class talks over the goal, it says Still too loud and keeps the old quiet. If the microphone is off or muted, it says
Can't hear anything and saves nothing. Set it again in another room, or on another device.

**Sound.** Chime, Gentle, or No sound. No sound at first. It plays when the room turns Too loud, at most once every 30 seconds,
and not again until the room has stayed under the goal for 10 seconds.

**When it stops.** Pause, a hidden tab, or closing the window turns the microphone off. When the tab comes back, or
21Board restarts, it starts again only if the microphone is still allowed. If the microphone stops, it pauses, or says
No microphone when none is left. A locked board keeps it listening, with no Pause, and its menu greyed.

**No microphone, no tile.** In Developer mode, the Widget Picker shows Noise Meter only on a device with a
microphone, and checks again when one is plugged in or out. iPads always show it. A Noise Meter that arrives another
way, such as by Board Sync, says No microphone and keeps its settings.

**Saved.** Only its settings: the look, the goal, the quiet from *Set to room…*, and the sound. They save and sync like
any widget's. The level, and the quiet it learns by itself, are never saved, synced, in Board history, or in a
`.21board` file.

**For IT**

- Audio never leaves the device. Every 50 ms the window turns a slice of sound into one loudness number and drops the
  slice. No recording, no storage, and no network. No voiceprint is made.
- Three filters weigh the sound close to how ears do. On stand-in sounds, an air vent lost about 10 dB, mains hum 20,
  talking 2, a projector's fan 2, and whispers none.
- The room's quiet starts at the one *Set to room…* saved, or at the average of the first 2 seconds. It drops as soon as
  2 seconds average more than 1 dB under it. It rises only after 15 steady seconds, to their average. Each Start begins
  again. Coming back to the tab doesn't.
- **Show numbers**, in its menu, is for trying the meter in real rooms. The title bar then reads `12 dB over quiet
  (−54)`: the last 3 seconds over the room's quiet, then that quiet in dBFS. It stops at 30. Keep the window at its usual
  size to see it all. It's off at first and never saved. It goes away when the widget leaves Developer mode.
- To skip the prompt on managed Chromebooks, allow the microphone by policy. See
  [Chrome policies](docs/CHROME-POLICIES.md).
- A server that sends `Permissions-Policy: microphone=()` turns the Noise Meter off. Allow `microphone=(self)`.
- Developer mode can't try a microphone widget from an uploaded file. Test it from the repo.

## District apps

21Sketch and 21DocCam are the district's own apps, each its own website. They open from the Widget Picker
in a window like any widget, and the window shows the live site, such as `https://sketchapp.ccsd21.org/`. 21Board
doesn't copy the apps or their work.

**For teachers**

- **Each app keeps its own work on the device:** 21Sketch's drawing and 21DocCam's camera choice. 21Board
  keeps only where the window is and whether it's open. Closing or deleting the window doesn't touch the app's work,
  and neither does *Erase everything* in 21Board's Settings, which says so. Whether the window shares work with the
  app opened on its own depends on the browser. See *Production and the test site* below.
- **One window per app.** Choosing it again in the Widget Picker brings its window forward, or opens it again. *Add
  to this page* doesn't add a second one from a file. A second 21Sketch window would only show the same drawing, and
  a second 21DocCam would start the camera again.
- **A window partly behind another: tap it once** to bring it forward. That first tap doesn't draw or press
  anything, because 21Board can't see taps inside another site's page. A window nothing covers takes every tap
  straight away, so two people can draw in 21Sketch and use another window at once. The outline may then stay on the
  other window. Move the window by its title bar.
- **The window menu** has *Refresh 21Sketch*, to load the app again, such as after the connection comes back, and
  *Open in new tab*. It has no *Reset…* or *Go back…*, because the app's work isn't
  21Board's to reset or bring back.
- **Backups, templates, the Google Drive folder, and Board history** keep the window's place and whether it's open,
  never the app's work. A board opened on another device opens that device's 21Sketch, with whatever is saved there.
  To move a drawing, use 21Sketch's own project file, a `.json`.
- 21Board's theme, accent color, and size don't reach these apps. They have their own settings.

**Production and the test site.** At `boardapp.ccsd21.org`, 21Board and the apps share one site, ccsd21.org. So
Chrome, on Chromebooks and the smartboards, treats the app in the window as the same app as on its own, with the
same saved work and offline copy. A line drawn in one appears in the other. On the GitHub test site,
`tylerloch.github.io/21Board`, the apps are another site, so Chrome keeps their storage apart inside 21Board:
separate work from the app opened on its own, and a separate offline copy. **On iPads, even at
`boardapp.ccsd21.org`, the window keeps its work apart from the app opened on its own.** Safari keeps a framed app's
storage apart whenever the page around it has another address, even on the same site. The window also needs its own
first visit online inside 21Board before it can work offline.

**Offline.** 21Board saves its own offline copy, but it can't save another site's pages. An app's window works
offline only once **that app saves its own offline copy** with a service worker of its own, and the device has
opened it online since. **Neither has one yet.** 21Board won't need to change when they do. Tested with a
copy of 21Sketch and a test worker. Offline, the window opened 21Sketch with the same drawing.

- Offline, the window's title says **Offline**, and a message says once that you're offline and the app works only
  if it's saved on this device. 21Board can't see into another site's page, so it can't tell whether the app
  loaded, and covers nothing. An app with its own offline copy works as usual. One without shows the browser's "no
  connection" page. When the connection is back, choose *Refresh 21Sketch* or *Refresh 21DocCam* in
  the window's menu. The same goes for a window that opened while the site was out of reach, such as before Wi-Fi
  was up, at a sign-in page, or with the server down. 21Board can't tell, so it doesn't reload the window by itself.
  *Ready to work offline* in Settings is about 21Board itself.
- 21Board never checks on the sites by itself. It sends them nothing beyond opening the window.

**For IT**

- **Framing.** Neither site sends `X-Frame-Options` or `Content-Security-Policy` today, so 21Board can show
  them. If they ever do, they must allow 21Board with `Content-Security-Policy: frame-ancestors 'self'
  https://boardapp.ccsd21.org`, plus `https://tylerloch.github.io` for the test site. They must not send
  `X-Frame-Options`, which can't name another site. If 21Board's own host ever sends a CSP, it needs `frame-src
  https://sketchapp.ccsd21.org https://doccamapp.ccsd21.org`.
- **Player.** A CSP for its page, `widgets/youtube-player/index.html`, needs `frame-src
  https://www.youtube.com https://drive.google.com https://player.vimeo.com https://docs.google.com`, plus `connect-src
  https://www.youtube.com https://vimeo.com` for titles, and `media-src blob:` for a video file. For PDFs it needs
  `worker-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, and `img-src blob: data:`. WebAssembly must be
  allowed, or PDFs say the device can't show them. Docs, Sheets, Drawings, and Forms show what the signed-in account
  can open. With third-party cookies blocked, private files need a
  [cookie policy](docs/CHROME-POLICIES.md). On an iPad, Google's *Allow cookies* button needs the
  widget frame's `allow-storage-access-by-user-activation`, which 21Board sets. The web filter must allow
  `drive.google.com` and `docs.google.com`. A `.gdoc` file holds its owner's email. 21Board never reads it. Drive plays what the signed-in account can open. In a
  kiosk, or with third-party cookies blocked, only files shared with *Anyone with the link* play. Google Slides shows
  what the signed-in account can open. In a kiosk, or with third-party cookies blocked, only slides shared with *Anyone
  with the link* or published to the web show. YouTube's player also contacts Google's ad servers.
- **Weather.** A CSP for its page, `widgets/weather/index.html`, needs `connect-src https://api.open-meteo.com
  https://air-quality-api.open-meteo.com https://archive-api.open-meteo.com https://geocoding-api.open-meteo.com
  https://api.weather.gov`. A web filter must allow those five sites too. No cookies, sign-in, or key. Open-Meteo
  allows 10,000 calls a day from each Internet address. A window showing all day uses about 18. Past that, Weather
  uses the National Weather Service's forecast.
- **Camera (21DocCam).** Chrome asks for the camera on behalf of the page in the address bar, `boardapp.ccsd21.org`.
  Its prompt names that site and remembers the answer for it. On managed devices, allow the camera for
  `https://boardapp.ccsd21.org`, and for `https://doccamapp.ccsd21.org` so the app works on its own too. See
  [Chrome policies](docs/CHROME-POLICIES.md). Only the 21DocCam window gets the camera.
- **What the windows allow:** the same sandbox as every widget, which allows scripts, the app's own storage, forms,
  alerts and printing, pop-ups, and downloads. They also allow full screen, the clipboard, sound, and the camera
  for 21DocCam. Tested with copies of the apps, all of this works: saving PNG and project files, full screen,
  copying a picture, the camera, sound, alerts, printing, and the app's own offline copy. The sandbox stops an app
  from sending 21Board's tab elsewhere. 21Board sends the apps nothing.
- **Kiosk.** The apps work in a kiosk like any widget, without *Open in new tab*, since a kiosk can't open tabs.
  An app saves its offline copy only when its page loads, and in a kiosk that happens only in its window. For a
  kiosk to use the apps offline, launch it online once **with each app's window open**, after that app's offline
  worker is deployed. The camera policy above applies to the kiosk's organizational unit too.
- The addresses live only in `widgets/registry.js`, marked `external: true`. See docs/WIDGET-SDK.md, "The district's
  own apps". A `.21board` file names the app, never an address. The apps aren't part of 21Board's offline copy or
  its release stamp.

## Board history

21Board keeps earlier versions of the board on the device, in a database apart from the board itself. It saves one:

- while the board changes, at most every 10 minutes, once it has settled for a minute;
- when 21Board opens;
- when a widget's content is suddenly emptied, such as a note cleared;
- before every risky action: Reset, Delete, Close all, changing or removing the photo, Import, going back, and Erase
  everything.

With Board Sync, it also saves a page before changes from your other devices change it. That's at most about once an
hour while nothing changes on that page here, and always before a merge deletes something or settles a clash. Pages
deleted on any device stay 30 days under *Deleted pages*, with *Bring back* and the time they were deleted, by the
clock of the device that deleted them. They're listed at once, while their Undo is still offered too. Identical
content is never saved twice. A Player's picture or PDF is kept once, however many versions show it. *Save
this version now* keeps a named version until you delete it. A version keeps a pinned window's content. Going back
brings a pin back.

**Columns.** Opened from Settings → Classroom → *Board history…*, Board history opens inside Settings, beside the
list. Tap a version to open it beside Board history, and it stays marked in the list. That column shows the version's
time, a preview with each window, what changed after it, and how it differs from now, then *Go back to …*, then each
window of that version with *Put back* where it differs. Tap the version again to close it. The Undo strip, the
suggestion *Before the last big change*, *Deleted pages*, *Save this version now*, what's kept, and the copies in the
Google Drive folder stay in Board history's column.

Opened from a window's *Go back…*, a message, or the empty board, the same panel opens at the screen edge with Board
history first, and a version beside it. Each column is as wide as Settings at the chosen size of windows and menus. On
a 1366 × 768 Chromebook all three fit side by side at the usual size. Where one doesn't fit, such as at a large size,
it covers the column before it, with *‹ Settings* or *‹ Board history* to go back. Escape closes the whole panel. The
keyboard moves into each column as it opens, and back to what opened it as it closes. *Go back*, *Put back*, *Undo*,
*Bring back*, and a folder copy close the whole panel, so you see the board.

**Off**, in Settings → Advanced → *Save a version automatically*, stops the first three. Nothing is saved while you
work, when 21Board opens, or when a note is cleared. A version is still saved before each risky action, so Undo keeps
working, and when you tap *Save this version now*. Versions already saved stay until you delete them.

**What's kept:**

- the newest 20 versions;
- one an hour for 48 hours;
- the first and last of each day for 30 days;
- one a week for 12 weeks;
- safety versions for a week;
- the version before a big change for a month.

Only hours, days, and weeks the board was used count, so a summer break doesn't empty it. Board history lists the
first four the same way, a line each: *The 20 most recent versions*, *Hourly versions for the past 2 days*, *Daily
versions for the past 30 days*, *Weekly versions for the past 12 weeks*. When Board history needs more room, because
it has used its share of the device's storage or the device is full, the oldest versions go first. Versions you save
are never deleted to make room. Photos are stored once.

**Going back never changes the theme, accent color, or default widget language.** A running timer comes back paused,
and a running stopwatch comes back stopped. If going back can't finish, 21Board says why and the board stays as it
was. *Erase everything* keeps Board history, so *Go back* on its message puts back the page you were on. If the board
as it is can't be kept first, 21Board asks before erasing. *Erase, including Board history* erases it too.

**When the device runs out of space** and the browser refuses a save, Board history gives up a little at a time, and
the save is tried again after each step, a few times at most. First go the photos kept with older versions, then the
10 oldest versions. It never gives up the newest versions, the first and last of each of the last 7 days the board
was used, the versions you saved, the safety versions, or the one before a big change. A message says so once, and
Settings → Classroom → *Go back to an earlier version* says *Space is low on this device*. Chrome doesn't tell a
page how much space is left, so 21Board goes by refused saves.

**In the Google Drive folder.** When Board Sync is set up and *Keep history copies in the folder* is on in Settings
→ Board Sync, about one copy an hour, and every version you save, goes to “Board history” inside the folder. Copies
leave out the background photo. A copy names its pictures in Photos. Copies are named like
`Room 12 2026-11-10 09.45 (smartboard) [7c1e9a-k3j9].21board`.
They hold only this device's own changes. Work merged from another device is in that device's copies. Each device
thins only its own copies, and files ending in “saved” stay. Another device, even one that was reset, can bring a
board back from them in Board history → *In your Google Drive folder*. They can include student names.

Board history isn't a backup. If the browser clears 21Board's data, history goes too. The code is section **13c** of
`board.js`, and the records are in docs/DATA-FORMAT.md, "Board history".

## Board shape and size

| | |
| --- | --- |
| **Widescreen (default)** | The board is 16:9, as large as fits the window and centered, with the rest of the window lightly shaded. Every screen shows the same layout, so a board planned on a laptop looks the same on the smartboard. Windows can't go in the shaded margin. |
| **Fill** | Settings → Appearance → *Board shape* → *Fill*. The board fills the whole window at the chosen size. On a smaller screen, windows move to fit. |
| **Size of windows and menus** | Settings → Advanced, − and +, from 50% to 200%. The default is **80%**. It sets how big title bars, menus, the Widget Picker, Settings, and widget contents are, as on a 1920 × 1080 screen. Windows keep their place and footprint when it changes. Menus, the Widget Picker, Settings, and messages never grow past the screen, since a size picked on a smartboard can reach a tablet in a backup. |
| **iPad and iPhone** | iOS takes swipes at the top and bottom of the screen for itself. Opened from the Home Screen, the board keeps at least 32 px clear at the top and 24 px at the bottom. The background still runs to every edge. A Safari tab and every other device use the whole window. |
| **Tip** | When the 16:9 board leaves much of a very wide, tall, or narrow window unused, a small tip in the shaded margin offers *Fill the window*, which switches to Fill. *Hide* keeps it away for the session. There's no tip when the margin is too small for it. |

Both settings are saved with the board and in exports. Boards saved before they existed are converted once when
opened, and keep their layout as it looks on that screen. The code is section **6a. Board shape and scale** of
`board.js`. See also docs/DATA-FORMAT.md, "Layout space".

## Tests

```bash
npm install --no-save playwright && npx playwright install chromium
node tests/run.js                    # all suites
node tests/run.js weather            # only the suites whose title has "weather"
node tests/run.js "Board history"    # only that suite, since it's a whole title
node tests/run.js weather --verbose  # every check, not only the failures
node tests/quick.js                  # the checks that need no browser, before each push
```

Each suite prints its failures and how many checks passed. The suites are in `tests/suites/`, one file per area,
and `tests/run.js` runs every file there. A new suite goes in its area's file. A new area gets a file of its own.
`WORDS_RECORD=1` saves every text the board shows, per suite, to `tests/output/words-seen/`. `node tools/words-seen.js`
compares two runs.

A typed ' matches a title's ’, and " matches “ and ”. Words that match no title stop the run and show the closest
titles. Each suite may run three times its time in `tests/timings.json`, and at least 10 minutes. Then it fails, its
windows close, and the next suite starts. `TEST_LIMIT=<minutes>` sets one limit for every suite, and `TEST_LIMIT=0`
turns it off. A check that fails after its suite ended still fails, and names its suite. A stopped suite's late
checks don't count. The *Test runner* suite checks these rules on the suites in `tests/fixtures/runner/`.

The *District apps* suite uses stand-ins for 21Sketch and 21DocCam. The *Video Player* and *Player* suites use
stand-ins for YouTube, Google Drive, Google Slides, and Vimeo. The *Weather* suites answer for Open-Meteo and the
National Weather Service with saved answers from `tests/fixtures/weather/`. The *Calendar* suites use stand-ins for
calendar links, Google's Calendar API, and `keys.json`. The tests never reach the real sites.

The *21Board Helper* suites load the real extension in full Chromium, with stand-in websites on this computer. Without
full Chromium or `openssl`, they say *skipped*.

The second *Opens maximized* suite installs 21Board as an app in a real Chrome window, on an Xvfb screen of its own,
and in Chrome's headless mode. It needs Xvfb, the package with `xvfb-run`, and the full Chromium that `npx
playwright install chromium` brings. If either is missing, it says *skipped* and goes on. The count says how many
checks were skipped. On GitHub, a skip fails.

The *Board Sync* suites play two or three devices sharing a Google Drive folder, in scenarios numbered 1 to 61. Each
device is a browser profile of its own. The tests bring files from one device's folder to another's as Google Drive
would: late, cut short, out of order, or twice, with clocks that disagree. `node tests/merge.js` tests the merge
itself, `board.js` section 13d, in Node with no browser: the rules, reading device files, and a randomized run of
devices changing and merging one board. It takes about 4 minutes on up to 4 of the machine's cores, and
`tests/run.js` runs it as a suite too. `MERGE_THREADS` sets another number of cores.
For a deeper run, `MERGE_LANG` and `MERGE_OLD` make language changes and devices on the older release more common.
`node tools/test-halves.js` runs the whole of `tests/run.js` as two halves at once, in about 40 minutes, and adds up
the results. It takes a filter too. It won't start while 15 or more test runs are going.

The *Board in Chrome* suites run the Helper's real bridge and store against a stand-in Chrome Sync that every device
shares. The *Labs Helper, real* suites load the labs Helper itself in Chromium, with stand-in sites. They say *skipped*
when that Chromium can't load an extension. `node --test extension/test/*.test.mjs` tests the Helper's store in Node.

The *Live sync* suites answer every socket to 21Cast's matching service with a stand-in, `matchServer` in
`tests/lib.js`. `tests/run.js` closes any other socket to it. `node tests/live-math.js` tests the pairing math in
Node. It runs as a suite too.

GitHub tests every push. First it runs `node tests/quick.js`, and `tests/run.js` starts only once that passes. How much
of it runs depends on what changed since a commit that passed (`tools/ci-tested.js`):

- **Nothing a test uses,** such as main after a merge of a tested branch: none of it.
- **Only some widgets or docs:** the suites that use them, in as few parts as they need. For a widget with a `modes/`
  folder, one mode's file and picture need only that mode's suite.
- **Anything they share,** such as `board.js`, the SDK, the rest of `widgets/registry.js`, or `tests/lib.js`: every
  suite, in 15 parts at once, in 15 to 20 minutes.

Every suite also runs each night, to be done before school, and in a run started by hand or run again. The night run
is set for 9:20 PM Central, and GitHub often starts it hours late. A few checks run in Safari's engine then too
(`tests/safari/`). It isn't a real iPad, so try one before a big release. When a morning fails, GitHub opens an issue
that names the checks, and closes it once a morning passes (`tools/morning.js`). `node tools/changed.js <commit>` says
what changed since a commit, and which suites that needs. `tests/uses.json` has what each suite uses: the widgets it
opens, and the files it reads. A suite that isn't in it always runs, and so does each suite in a file of suites that
changed. GitHub installs the fonts the tests are written with, so text measures the same. `.github/fonts/` makes Inter
the system font too, for text the board's own font doesn't draw. `node tools/ci-wait.js` waits for the pushed commit's
run, then prints each part and every failure, or the quick checks' failures, or the run that already tested the files.
It prints nothing while it waits. It needs the GitHub CLI, `gh`. After a run of every suite, add `--save-timings` to
save how long each one took to `tests/timings.json`, and what it used to `tests/uses.json`. It says when they're out
of date. `PART=k/n` uses those times to give each part about the same work.

`node tests/quick.js` runs the checks that need no browser, all at once, in about 10 seconds. They cover the release
stamp, the built files, the words, the docs that follow the code, the third-party files, the tests' waits, and the
Calculator's, Calendar's, and Mini Browser's engines. Most of them run in a suite too.

`node tests/waits.js` fails a new wait of 1 s or more that doesn't say why, and an `eventually()` whose answer is
dropped. It counts `waitForTimeout`, `sleep()`, and waits in the page. A helper's wait counts at each call. A wait it
can't time, such as one to a deadline, counts too.

`node tools/flakes.js` reads the logs of the GitHub runs that failed in the last 30 days, and lists each suite by how
many runs it failed in, with each failure and its log. A suite that failed in three or more needs fixing. After a
failure, `tools/ci-wait.js` says how often that suite failed before. Nothing is saved in the repo. GitHub keeps each
failure with its run.

`node tests/calc-engine.js` tests the Calculator's math in Node, with the answers Desmos gave. It runs as a suite too.

`node tests/calendar-engine.js` tests the Calendar's dates, its .ics reader, its links, and the CCSD21 data in Node. It
runs as a suite too.

`node tests/mini-browser-engine.js` tests which addresses Mini Browser opens, its bookmarks, and the math of Zoom and
Crop in Node.

`node tests/words.js` checks every words table and the SDK's words engine in Node, in about a second. It runs as a
suite too. `node tools/words.js` runs just the table check. The *Languages* suites also switch windows' languages on
the board, and open each converted widget in the pseudo language and in Russian, to find English left over or
words cut off.

`node tests/docs.js` checks the docs that must follow the code, in Node. docs/PRIVACY.md must list every site the
shipped code names, and each guide's `index.html` must match its build. It runs as a suite too.

The tests check that the release stamp matches the files, with `node tools/release.js --check`. If that fails, run
`node tools/release.js`. The *Updating* suites serve one release, then a changed one. They check that it installs
itself at the next start or after an hour away, and waits while it would get in the way. They check the message after
3 days, *Update* in every open tab, that a device never runs part of each, that an update downloads only the files
that changed, and that a clean-up never loses an offline copy, or saves it again if it does.

## Browser support

Built for current **Chrome** and Chromium-based Edge. Works with Safari on **iPadOS 26** or later and macOS, and current
Firefox. PDFs need Chrome 140 or later. Below that, a PDF window says the device can't show it, and the PDF stays saved.
Full screen is hidden where the browser doesn't support it. Noise Meter works in all four wherever there's a microphone.

## Third-party files

- `sdk/emoji/`: the Symbol Picker's data, from *emojibase-data* 18.0.0 by Miles Johnson, under the MIT License. Its
  emoji names and search words are Unicode CLDR's, under the Unicode License v3. Both are in `sdk/emoji/LICENSE.txt`.
  `tools/emoji.js` builds it from that version only, leaving out 14 grown-up emoji. The School tab's names and words
  are ours, in `tools/emoji-school.js`. No emoji font is bundled. Each device draws its own.
- `widgets/notes/fonts/CrayonLibre-21Board.woff2`: *Crayon Libre* 1.05 by GGBotNet, released under CC0 1.0, public
  domain (`widgets/notes/fonts/CrayonLibre-LICENSE.txt`). It gives the Notes Chalkboard theme hand-drawn chalk
  lettering on every device, Chromebooks included. `tools/build-chalk-font.py` makes this file from the original,
  reusing the font's own chalk strokes. It gives it a print, non-cursive lowercase l whose bottom trails off like
  chalk as the hand lifts, a flag on the 1 and bars on the capital I so l, 1, and I differ, a Q with a plain straight
  tail, and a two-dot colon, since the original's looked like a semicolon. It drops the pictograph emoji. WOFF2,
  about 60 KB.
- `widgets/notes/fonts/Excalifont-Regular.woff2`: *Excalifont* by Excalidraw (based on Virgil by Ellinor
  Rapp), used unmodified under the SIL Open Font License 1.1 (`widgets/notes/fonts/Excalifont-OFL.txt`),
  for the Notes Whiteboard theme, and for Russian and Ukrainian letters in the Chalkboard theme.
- `fonts/Inter-21Board.woff2`: *Inter* 4.001 by Rasmus Andersson and the Inter Project Authors, under the SIL Open
  Font License 1.1 (`fonts/Inter-OFL.txt`). It's the font of 21Board and every widget. `tools/build-inter.py` makes it
  from the original in the google/fonts repository: opsz pinned at 14, the weight axis kept with its regular a little
  heavier, I with bars and l with a tail, -> kept as two characters, and cut down to the letters 21Board shows in
  English, Spanish, Russian, Ukrainian, and Greek. About 64 KB.
- `sdk/pdfjs/`: *PDF.js* 6.5.438 by Mozilla, under the Apache License 2.0 (`sdk/pdfjs/LICENSE`), the modern build,
  unmodified. It reads and draws PDFs in the Player. `sdk/pdfjs/shims.mjs` is ours: it adds the few newer built-ins
  PDF.js expects, for iPadOS 26.0 and 26.1. Its WebAssembly parts in `sdk/pdfjs/wasm/`, each with its license there:
  *OpenJPEG* for JPEG 2000 pictures (BSD 2-Clause), *JBIG2* from PDFium for black-and-white scans (BSD-style), and
  *qcms* for color (MIT), each built for PDF.js by Mozilla. `sdk/pdfjs/iccs/` holds one small color profile, under
  CC0 1.0. Left out: Chinese, Japanese, and Korean character maps, the standard fonts, the scripting engine, and the
  viewer. About 2.2 MB, loaded the first time a PDF opens.
- `widgets/calculator/fonts/InterItalic-21Board.woff2`: *Inter* Italic, the same, cut down to the Calculator's letters
  a, b, n, and x, and the word "of" in all four languages. About 5 KB.

**For IT:** The tool checks each original's SHA-256 before it builds. `tools/build-inter.py --check` rebuilds and
compares the bytes. `node tools/vendor.js` lists every third-party file, its version, license, and source, and the
SHA-256 of each file kept as it came. `--check` fails if one changed, and the tests run it. `--outdated` asks npm for a
newer PDF.js or emojibase-data, and `.github/workflows/vendor.yml` runs it on the 1st of each month.

## License

Copyright 2026 Community Consolidated School District 21. These licenses cover every version of 21Board,
including those published before they were added.

- **Code:** [Apache License 2.0](LICENSE). Copy it, change it, share it. Keep the [notice](NOTICE).
- **Documentation:** [CC BY 4.0](LICENSE-DOCS). Share it with credit.
- **The 21 gear, the goat, and the CCSD21 name** belong to the district. Neither license covers them.
- **Fonts** keep their own licenses. See [Third-party files](#third-party-files).
