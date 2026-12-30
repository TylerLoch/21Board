# 21Board Helper

One Chrome extension that IT installs, for everything 21Board can't do alone. Without it, nothing changes.

- **Websites that refuse a window open,** from an address, a bookmark, or a link.
- **The address, title, and star follow the website.** Back and Forward do too.
- **New-tab links open in the window.**
- **A drag in Zoom scrolls the website.**
- **Signing in works where the website lets it.** See [Signing in](#signing-in).
- **A website follows on two devices** with Live sync. See [Live sync](#live-sync).
- **The board opens on any school Chromebook** the teacher signs in to. See [Board in Chrome](#board-in-chrome).

It keeps nothing about websites, and contacts no one. It keeps a copy of the board in Chrome Sync, unless you or the
teacher turns that off. It works in Chrome 141 or newer and on ChromeOS, not on an iPad.

## For IT

### Before you install

- **Your web filter must check pages inside pages,** such as GoGuardian's *Filter Embedded Content*. With the Helper, any
  website the filter allows can open in 21Board.
- **Install it for teachers and smartboards, not students.**
- **Try it on one organizational unit first.**

### Try it first

This makes a copy for one computer, with the same ID every time. It works at both of our addresses,
`https://boardapp.ccsd21.org/` and `https://tylerloch.github.io/21Board/`.

```bash
node tools/helper.js --unpacked --out <folder>
```

In `chrome://extensions`, turn on Developer mode, choose **Load unpacked**, and pick the folder. Your settings and the
device's own name don't reach a copy loaded this way.

### Install from the Chrome Web Store

1. Build the copy for the store. Zip what's inside the folder, so `manifest.json` is at the top.
   ```bash
   node tools/helper.js --store --out <folder>
   ```
2. In the Admin console, open Devices › Chrome › Apps & extensions › Users & browsers › Additional settings. Under
   **Chrome Web Store permissions**, let your organization publish private items.
3. Sign in to the Chrome Web Store Developer Dashboard with your school account. Add the ZIP as a new item, and choose
   **Private** for who can see it. Google reviews private items too.
4. Once it's approved, add the Helper in Apps & extensions, from the Chrome Web Store. Choose **Force install**.

To update it, upload a new ZIP with a higher `--version`. Chrome does the rest.

The store's copy leaves out `enterprise.deviceAttributes`, so Board Sync doesn't name a Chromebook by its location.

### Install from your own website

1. Build the folder.
   ```bash
   node tools/helper.js --out <folder>
   ```
2. In Chrome, open `chrome://extensions`, turn on Developer mode, and choose **Pack extension**. Pick the folder. The
   first time, leave the key empty. Chrome makes one beside the folder, `<folder>.pem`. Move it to the password vault,
   never into this repository.
3. Write `update.xml` with that key. This also gives the extension's ID, which never changes.
   ```bash
   node tools/helper.js --out <folder> --key <key.pem>
   ```
4. Put the packed file, renamed `21board-helper.crx`, and `update.xml` at `https://boardapp.ccsd21.org/helper/`. Keep
   both there when you upload a new 21Board.
5. In the Admin console, open Devices › Chrome › Apps & extensions › Users & browsers. Add the Helper from a custom
   URL, with its ID and `https://boardapp.ccsd21.org/helper/update.xml`. Choose **Force install**.

For another 21Board address, add `--origin https://board.example.org --base /21Board/` to both commands. `--also
https://try.example.org/21Board/` adds a second one, such as one for trying new versions.

**Give 21Board a host of its own, on https only.** The Helper goes by the host's name, on any port, and by the names
under it. It turns `http` into `https` for them before anything leaves the device, so a fake page on an unsafe network
gets no help. A test copy of 21Board on `http` at that name won't open where the Helper is.

### Update it on your own website

A new 21Board can bring a new Helper. Its version is in `manifest.json`. Do steps 1 to 4 again, with the same key, and
replace both files. If Chrome says a CRX file is there already, choose **Proceed anyway**. Chrome updates the Helper
within hours, and only to a higher version. To raise it yourself, add `--version 1.0.3` to both commands.

### Settings

Set them as the extension's policy. They take effect within seconds. A website that's already open changes at its next
page.

```json
{ "on": { "Value": true }, "neverSites": { "Value": ["example.org"] }, "boardInChrome": { "Value": true } }
```

| Setting | Default | What it does |
| --- | --- | --- |
| `on` | `true` | `false` turns off the help for websites. Mini Browser then works as it does without the Helper. |
| `neverSites` | None | More hosts the Helper never helps. Each covers the names under it. |
| `boardInChrome` | `true` | `false` pauses Board in Chrome. Nothing is read or written, and boards stay on every device. |
| `clearBoardInChrome` | `false` | `true` deletes every copy in Chrome, and pauses Board in Chrome while it stays `true`. |

### Permissions

Chrome sums these up as *Read and change all your data on all websites*. Here is what each one does.

| Permission | Why |
| --- | --- |
| `https://*/*` | A window can show any website. Chrome counts taking off a refusal as changing the website. |
| `http://*.boardapp.ccsd21.org/*`, `http://*.tylerloch.github.io/*` | Turns 21Board's own `http` addresses into `https`. |
| `declarativeNetRequestWithHostAccess` | The rules that take the refusal off, and the ones that keep a website from steering its sign-in window. |
| `webNavigation` | Says where a website window is, when a page refuses, and when a website opens a pop-up. Chrome tells it about every tab. It uses only 21Board's. |
| `scripting` | Puts the Helper's scripts in a website window, and in a 21Board that was open before the Helper came. |
| `storage` | Reads your settings, and keeps the board's copy in Chrome Sync. |
| `enterprise.deviceAttributes` | Names the Chromebook by the location or asset ID you gave it. Not in the store's copy. |

No script runs in every website. In a website window, the scripts keep new-tab links and pop-ups in the window, scroll
for Zoom, and take service workers off. They tell the window the page's title, that someone tapped it, and whether a
sign-in page turned it away. They read nothing else, unless [Live sync](#live-sync) is on.

One small script comes before the page, to take service workers off in time. Chrome picks its websites by name, so it
loads in other tabs of a website that's open in Mini Browser too. It does nothing there. With no Mini Browser open, it
loads nowhere.

### When it helps

A website is helped only when all three are true:

- 21Board is the tab's page.
- 21Board itself asked for the website.
- The website isn't on the never list.

So a frame inside a website is never helped. Nor is a website in another tab, or one in 21Board while 21Board shows
inside another page.

A website can send itself to another one. If that one refuses, Mini Browser asks for it, so it's helped too.

The rules go by 21Board's address, so they cover every window that shows a website, such as a Player. The other
scripts run only in Mini Browser, except the ones for [Live sync](#live-sync).

**The never list:** `ccsd21.org` and 21Board's own hosts, account and admin pages at Google and Microsoft, Google
Password Manager, My Activity, Takeout, Google Pay, Gmail, Outlook, and the Chrome Web Store. Also any address with
`checkout` or `payment` as a whole part of its path. `sites/rules.js` has every host. Sign-in pages, Drive, and Docs
aren't on it.

### What a helped website loses

- **Its framing rule,** `X-Frame-Options`.
- **Its whole Content Security Policy, when that holds the framing rule** (`frame-ancestors`). That policy can also
  limit which scripts the page runs, so the page goes without that protection.
- **Its service worker,** which would bring the refusal back. Mini Browser takes off every website's.

A sign-in page loses them too.

They go only for that website, in that window. A framing rule guards against clickjacking. The page around this website
is 21Board, and the address shows above it, unless a teacher turns off *Show toolbar*. The website still can't reach
21Board's page or the saved boards. The same website in a tab keeps everything.

### Signing in

- **Most Google buttons open a pop-up.** A pop-up to Google, Microsoft, Apple, Clever, or ClassLink gets a small window
  of its own, and the website hears back from it. Only the sign-in moves that window on. A page there that isn't a
  sign-in page closes by itself. The website's own gets a minute, and any other, such as your district's login, gets
  five. Every other pop-up opens in the website's window.
- **Some websites go to the sign-in page itself.** Clever's opens in the window. Google's turns every window away, and
  the Helper doesn't get around that. Mini Browser then offers to open the website in a small window. The teacher signs
  in there and closes it, and the website loads again on the board.
- **Some stay signed out.** Many websites keep a sign-in from showing inside another page. The Helper changes no
  cookies. *Open in new tab* works for those.
- **Never on a locked board or in a kiosk.** No sign-in window opens there.

### Live sync

While two devices are live and show the same website, in Mini Browser or a Google file in a Player, two more scripts run
in it, and in the frames inside it. What a person does on one device is done again on the other: scrolls, taps, drags,
keys, choices, typing, and a video's play, pause, and jumps. It goes straight from one device to the other, encrypted, and
nothing is kept.

Live sync isn't in 21Board yet. Until it is, these two scripts never run.

- **Never read:** a password box, any box in a form with one, and boxes for a sign-in name, an email address, a card
  number, or a one-time code. Nor a file, what's written in an editor with its own formatting, or an address with a
  token in it.
- **Never there:** sign-in pages and the never list.
- **Only where both show the same website.** Text typed in one website never goes into another.
- **What a tap sends goes once.** Both devices may be signed in to one account, so only the device where the person
  tapped sends anything, such as a post or a point. On the other, the scripts hold what the page would send until someone
  touches that device. Reading, searches, and GraphQL queries still go, and so does what the page was sending anyway. On a
  WebSocket, the hold lasts two and a half seconds.
- **The website's answer goes over.** The other device's copy gets it in place of its own, so both show the same: up to
  300 KB for each, straight across, and never kept. An answer from an address that signs someone in never goes. With no
  answer, the copy loads the page again once nobody's busy.
- **Someone's own words come first.** While someone types in a website, taps on the other device wait, and nothing loads
  over it. After someone writes in an editor, the other device loads the page again at its first tap, so nobody works on
  an old copy.
- **Forms.** Where a form leads to a page with no address of its own, the other device stays where it is until the next
  link.
- **It stops** as soon as the two aren't live.

Both devices need Helper 1.1.0 or newer.

### Board in Chrome

The Helper keeps a copy of the board in Chrome Sync, in the teacher's school Google account. A new Chromebook opens it
with no taps. Pictures stay on each device. README.md's [Board in Chrome](../README.md#board-in-chrome) says
what teachers see.

- **Only the Helper's background page reads the copy.** Its scripts in websites can't.
- **Each 21Board address has a copy of its own,** so a board for trying things never mixes with a real one.
- **Turn on Chrome Sync** in the Admin console, under **Devices › Chrome › Settings › Users & browsers**. Leave
  **Extensions** out of the sync types turned off (`SyncTypesListDisabled`).
- **Chrome Sync is a Core Service** of Workspace for Education. Workspace data regions list Drive, not Chrome Sync.
- **Install or pin 21Board too,** so the Chromebook opens it at sign-in.
- **Leave shared accounts out:** substitute, room, and test accounts.
- **Its status page** has sizes and times, never what's on a board. In `chrome://extensions`, open the Helper's
  **Details**, then **Extension options**.

### What it can't do

- Open a website that hides itself inside other pages with a script of its own.
- Show a Google button that Google refuses to draw inside another page.
- Keep a form's answers when the page it leads to refuses a window. That page loads again without them.

### Remove it

Take it off the install list. Chrome removes it, and Mini Browser goes on without it. A website that's open stays as it
is, and its new-tab links can open tabs until it loads again.

**Clear the boards first.** Removing the Helper should delete every copy in Chrome. Don't count on it until you've tried
it on a real Chromebook. Set `clearBoardInChrome` to `true`, wait a day, then remove it. To pause the Helper, set `on` and
`boardInChrome` to `false`.

## Files

| File | What it is |
| --- | --- |
| `manifest.json`, `origin.js`, `schema.json`, `sites/rules.json` | Written by `tools/helper.js` for 21Board's addresses. Never edited by hand. |
| `icons/` | 21Board's icon, for Chrome's list of extensions and the store. |
| `sw.js` | The background page. It loads the parts. |
| `sites/` | The part that opens websites. `rules.js` has the lists, and `background.js` the rest. `widget.js` runs in Mini Browser's and the Player's page, and `frame.js` and `page.js` in Mini Browser's website. `follow.js` and `again.js` run in a website on two live devices. |
| `chrome/` | The part for Board in Chrome. `store.js` has the rules for what's kept, `format.js` its shapes, and `background.js` the rest. `bridge.js` runs in 21Board's own page, and `status.html` is the status page. |
| `test/` | The Node tests. |

Mini Browser's side is `widgets/mini-browser/helper.js`. For Live sync, it's `widgets/site-live.js`.

A new part gets a folder like `sites/`, a row in `PARTS` in `tools/helper.js`, and a line in `sw.js`. After any
change, run `node tools/helper.js`, then:

```bash
node tests/quick.js
node tests/run.js "21Board Helper"
```

The browser tests need full Chromium, which `npx playwright install chromium` brings, and `openssl`. For stand-in
websites on `http`, `node tools/helper.js --test --origin http://<host> --out <folder>` makes a test build, and its name
says so.
