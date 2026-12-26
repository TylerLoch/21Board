# 21Board Helper (experiment)

A Chrome extension for school Chromebooks, set up by IT. It has three parts.

| Part | What it does | Stores | Policy key | Default |
| --- | --- | --- | --- | --- |
| **Board in Chrome** | Keeps each teacher's board in Chrome Sync, so it opens on any school Chromebook they sign in to. Pictures stay on each device. | Yes, in Chrome Sync | `boardInChrome`, `clearBoardInChrome` | On |
| **School sites** | Lets sites on IT's list open in 21Board's windows, even when they refuse to be shown inside other sites. | Nothing | `frameSites` | None |
| **New-tab links** | A link in a website inside 21Board that would open a new tab opens in the same window. | Nothing | `keepLinks` | On |

This is an experiment. It lives on the `labs` branch and never reaches 21Board's production site. The Helper teachers
use with Mini Browser is another extension, in [`helper/`](../helper/README.md). Test one at a time.

## Files

| File | What |
| --- | --- |
| `manifest.json`, `origin.js` | Written by `node tools/labs-helper.js` for one 21Board address. Never edited by hand. |
| `sw.js` | The service worker. The only part that reads Chrome Sync. |
| `store.js` | Board in Chrome's rules: what's kept, the budget, and IT's switches. Runs in the worker and in Node. |
| `format.js` | Keys, gzip, base64, chunks, and the hash. |
| `frames.js` | The rules for school sites, from IT's list. |
| `cs.js` | The bridge to 21Board, in the board's top frame only. |
| `links.js`, `links-main.js` | New-tab links, in every frame. They act only in a website window inside 21Board. |
| `schema.json` | IT's policy. |
| `status.html`, `status.js` | Each part's state, sizes, and times. Never board content. |
| `test/` | `node --test extension/test/*.test.mjs` |

## Build it

```sh
node tools/labs-helper.js --origin https://<test host> --base /<path>/ --id <extension id> --version 0.2.0
node tools/labs-helper.js --check
```

The folder as committed is built for `https://board.example.org/21Board/`, which is no real site. Build it for the
test host before any install, never for 21Board's production site.

Pack the folder in Chrome with the district's key, then put `21board-helper.crx` and `update.xml` beside 21Board at
`<base>/extension/`. Keep the `.pem` in the password vault. Never commit it.

`--parts chrome` writes a narrow Helper with Board in Chrome alone and access to the board's address only. Same files,
same key, same ID.

## For IT

- **Install:** force-install from a custom URL, with the ID and `https://<test host>/<base>/extension/update.xml`.
  Install or pin 21Board too, so the Chromebook opens it at sign-in.
- **The narrow Helper** (`--parts chrome`) has Board in Chrome alone, with access to the board's address only. Use it
  if the school sites and new-tab links aren't needed.
- **Policy:**
  ```json
  { "boardInChrome": { "Value": true }, "keepLinks": { "Value": true }, "frameSites": { "Value": [] } }
  ```
- **Pause it** with `boardInChrome` false. Boards stay on every device.
- **Delete every copy** with `clearBoardInChrome` true. Board in Chrome stays paused while it is true, so no board
  writes its copy back.
- **Never remove it to stop it.** Removing it should delete every copy in Chrome. Try that on a real Chromebook before
  you count on it. To retire it, set `clearBoardInChrome` true, wait a day, then remove it.
- **Permissions:** `storage` and `enterprise.deviceAttributes` for Board in Chrome, `scripting` to reach a board open
  before the Helper arrived and to load a refused school site once more from the page around it, `webNavigation` for
  the frame checks, `declarativeNetRequestWithHostAccess` for school sites, and access to every https site, since a
  window can show any site. No network of its own, no sign-in, and no Drive.
- **Only the Helper's background page reads the board.** Its scripts in websites can't.
- **School sites** act only in 21Board's own tabs. They need Chrome 141 or newer. On an older Chrome, the other two
  parts still work. A listed site loses its frame and script protections there. A policy with `frame-ancestors` goes
  whole. The help reaches every frame in a 21Board tab that loads a listed site, test widgets and frames other sites
  make too. A listed site that's refused loads once more, if it's the only frame in its page. So you may see two
  requests for it. A listed site that failed for any reason loads once more when the Helper starts or your list
  changes. Sign-in pages, Drive, Docs, Clever, ClassLink, and `ccsd21.org` are never helped.
- **Give 21Board a host of its own.** No other pages on it, on any port or on http, and no sites under it. Pages
  there can reach into 21Board's tabs. The help can also stay in a tab for a moment after 21Board leaves it.
- **Chrome Sync** is a Core Service of Workspace for Education. Workspace data regions list Drive, not Chrome Sync.
  In the Admin console, under **Devices › Chrome › Settings › Users & browsers**, turn on **Chrome Sync**, and leave
  **Extensions** out of the sync types turned off (`SyncTypesListDisabled`). Leave shared accounts out of the group.
