# 21Board Helper

A Chrome extension that IT installs. With it, [Mini Browser](../README.md#mini-browser) opens websites that refuse a
window, and knows where each one is. Without it, nothing changes.

- **Websites that refuse a window open,** from an address, a bookmark, or a link.
- **The address, title, and star follow the website.** Back and Forward do too.
- **New-tab links open in the window.**
- **A drag in Zoom scrolls the website.**
- **Signing in works where the website lets it.** See [Signing in](#signing-in).

It stores nothing, sends nothing, and contacts no one. It works in Chrome 141 or newer and on ChromeOS, not on an iPad.

## For IT

### Install

Try it on one organizational unit first.

1. Write a clean copy. The ID comes from the district's key and never changes. The first time, leave `--id` out, pack
   the folder to see its ID, and start again.
   ```bash
   node tools/helper.js --out <folder> --id <extension ID>
   ```
2. In Chrome, open `chrome://extensions`, turn on Developer mode, and choose **Pack extension**. Give it that folder
   and the district's key. Keep the key in the password vault, never in this repository.
3. Put the packed file, named `21board-helper.crx`, and `update.xml` at `https://boardapp.ccsd21.org/helper/`. They
   stay there when you upload a new 21Board.
4. In the Admin console, open Devices › Chrome › Apps & extensions › Users & browsers. Add the Helper from a custom
   URL, with its ID and `https://boardapp.ccsd21.org/helper/update.xml`. Choose **Force install**.

For another 21Board address, add `--origin https://board.example.org --base /21Board/` to step 1.

**Give 21Board a host of its own, on https only.** The Helper goes by the host's name. A page on that host counts as
21Board on any port, on `http`, or on a name under it. Serve it with
`Strict-Transport-Security: max-age=31536000; includeSubDomains`, so no network can stand in for it.

### Settings

Set them as the extension's policy. They take effect at once.

```json
{ "on": { "Value": true }, "neverSites": { "Value": ["example.org"] } }
```

| Setting | Default | What it does |
| --- | --- | --- |
| `on` | `true` | `false` turns the Helper off. Mini Browser then works as it does without it. |
| `neverSites` | None | More hosts the Helper never helps. Each covers the names under it. |

### Permissions

| Permission | Why |
| --- | --- |
| `https://*/*` | A window can show any website. Chrome counts taking off a refusal as changing the website. |
| `declarativeNetRequestWithHostAccess` | The rules that take the refusal off, and the one that keeps a website from steering its sign-in window. |
| `webNavigation` | Says where a website window is, when a page refuses, and when a website opens a pop-up. Chrome tells it about every tab. It uses only 21Board's. |
| `scripting` | Puts the Helper's scripts in a website window, and in a Mini Browser that was open before the Helper came. |
| `storage` | Reads your settings. The Helper saves nothing with it. |

No script runs in every website. In a website window, the scripts keep new-tab links and pop-ups in the window, scroll
for Zoom, and keep service workers off. They tell the window the page's title, that someone tapped it, and whether a
sign-in page turned it away. They read nothing else.

### When it helps

A website is helped only when all three are true:

- 21Board is the tab's page.
- 21Board itself asked for the website.
- The website isn't on the never list.

So a frame inside a website is never helped. Nor is a website in another tab, or one in 21Board while 21Board shows
inside another page.

**The never list:** `ccsd21.org` and 21Board's own host, account and admin pages at Google and Microsoft, Google
Password Manager, My Activity, Takeout, Google Pay, Gmail, Outlook, and the Chrome Web Store. Also any address with
`checkout` or `payment` as a whole part of its path. `sites/rules.js` has every host. Sign-in pages, Drive, and Docs
aren't on it.

### What a helped website loses

- **Its framing rule,** `X-Frame-Options`.
- **Its whole Content Security Policy, when that holds the framing rule** (`frame-ancestors`). That policy can also
  limit which scripts the page runs, so the page goes without that protection.
- **Its service worker,** which would bring the refusal back. It's off for every website in the window.

A sign-in page loses them too.

They go only for that website, in that window. A framing rule keeps a page from hiding a website under a trick. The
page around this one is 21Board, and the address shows above the website. The website still can't reach 21Board's page
or the saved boards. The same website in a tab keeps everything.

### Signing in

- **Most Google buttons open a pop-up.** A pop-up to Google, Microsoft, Apple, Clever, or ClassLink gets a small window
  of its own, and the website hears back from it. The website can't send that window anywhere else. Every other pop-up
  opens in the website's window.
- **Some websites go to the sign-in page itself.** Clever's opens in the window. Google's turns every window away, and
  the Helper doesn't get around that. Mini Browser then offers to open the website in a small window. The teacher signs
  in there and closes it, and the website loads again on the board.
- **Some stay signed out.** Many websites keep a sign-in from showing inside another page. The Helper changes no
  cookies. *Open in new tab* works for those.
- **Never on a locked board or in a kiosk.** No sign-in window opens there.

### What it can't do

- Open a website that hides itself inside other pages with a script of its own.
- Show a Google button that Google refuses to draw inside another page.
- Keep a form's answers when the page it leads to refuses a window. That page loads again without them.

### Remove it

Take it off the install list. Chrome removes it, and Mini Browser goes on without it. There's nothing to clean up.
To pause it, set `on` to `false`.

## Files

| File | What it is |
| --- | --- |
| `manifest.json`, `origin.js`, `schema.json`, `sites/rules.json` | Written by `tools/helper.js` for one 21Board address. Never edited by hand. |
| `sw.js` | The background page. It loads the parts. |
| `sites/` | The part that opens websites. `rules.js` has the lists, and `background.js` the rest. `widget.js` runs in Mini Browser's page, and `frame.js` and `page.js` in its website. |
| `test/` | The Node tests. |

Mini Browser's side is `widgets/mini-browser/helper.js`.

A new part gets a folder like `sites/`, a row in `PARTS` in `tools/helper.js`, and a line in `sw.js`. After any
change, run `node tools/helper.js`, then:

```bash
node tests/quick.js
node tests/run.js "21Board Helper"
```

The browser tests need full Chromium, which `npx playwright install chromium` brings, and `openssl`. For stand-in
websites on `http`, `node tools/helper.js --test --origin http://<host> --out <folder>` makes a test build, and its name
says so.
