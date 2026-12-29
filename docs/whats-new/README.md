What’s New in 21Board?: what changed, for teachers, one issue at a time.

It's published at https://claude.ai/artifact/1coqr6JRvdVVL1QtKLCnpr.

Teachers open it from **What’s new?** on the update messages, in Settings › About, and on the Teacher Guide, at
https://static.ccsd21.org/21board/whatsnew/. IT copies it there by hand, so copy it again after each release that changes
it. A link to boardapp.ccsd21.org opens the board's app, so it can't live there. GitHub Pages serves a copy at
https://tylerloch.github.io/21Board/docs/whats-new/.

## Update it

Every notable change teachers will see adds to it, in the same change: a new widget, a new choice, or a change in how
something works. Leave out fixes nobody would notice, and work behind the scenes.

1. Add the change to the newest issue in `page-src.html`. Say what teachers can do now, in the Teacher Guide's words.
   A big change gets a card with a picture. A small one gets a line under **And a few more**.
2. A new issue starts each Monday. Put it at the top with the next number, and move the older issue below it. The
   header names the newest issue and when it’s from, such as December 2026.
3. Pictures come from the Teacher Guide's `shots/`. Retake one there if it no longer matches.
4. Build it: `node docs/whats-new/build.js`.
5. Check it: `node docs/whats-new/check.js`.
6. Commit `index.html` with the change. The build writes it for GitHub Pages, and the check fails when it's stale.
7. Publish `dist/page.html` to the link above, with the screenshots in `dist/files.json` as its files.

The words follow CLAUDE.md's voice, and the Teacher Guide's rules for bold. Name a window menu by its title and ⌄, then the word menu, such as the **To Do ⌄** menu. `{{icon:id}}` draws a widget's icon from
the Teacher Guide's `tiles.json`, `[W]` the Widget Picker button, and `[S]` the screen shade's pull tab.
