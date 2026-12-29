The Teacher Guide: 21Board for K-8 teachers, with every widget.

It's published at https://claude.ai/artifact/2vXnMT4JJAkm5y6dnjC8YG.

Teachers open it from Help in the Widget Picker, at https://static.ccsd21.org/21board/teacherguide/. IT copies it
there by hand, so copy it again after each release that changes it. A link to boardapp.ccsd21.org opens the board's app, so
it can't live there. GitHub Pages serves a copy at https://tylerloch.github.io/21Board/docs/teacher-guide/.

## Update it

1. Change the words in `page-src.html`. `[W]` draws ▦, `[L]` the padlock, `[S]` the screen shade's pull tab, and `[H]` Help's
   question mark.
   `{{tile:id}}` and `{{icon:id}}` draw a widget's tile or icon from `tiles.json`. A tile shows its card's line, the
   one under the card's name. `{{version}}` is the release's name, from `sw.js`. For a new widget, copy its id, name,
   color, icon, and description from `widgets/registry.js` into `tiles.json`. Type plain spaces. The build keeps ⌄ with
   the word before it, ‹, ▶, and a path's › with the word after, a card's math on one line, and the last two words of
   every item in a widget card together.
2. Retake the screenshots that changed: `node docs/teacher-guide/work/shoot.js <scene> …`. With no scene it takes them
   all. The scenes are in `work/scenes.js`.
3. Build it: `node docs/teacher-guide/build.js`.
4. Check it: `node docs/teacher-guide/check.js`.
5. Commit `index.html` with the change. The build writes it for GitHub Pages, and the check fails when it's stale.
6. Publish `dist/page.html` to the link above, with the screenshots in `dist/files.json` as its files.

## Bold

Words a teacher finds on screen are bold, exactly as the screen shows them: buttons, menus with their ⌄, menu rows,
Settings and its rows, tabs, presets, values, and messages. Bold replaces the quote marks around a message. A path keeps
its › plain: `<b>Settings</b> › <b>Appearance</b>`. A window menu is its name and ⌄, then the word menu:
`the <b>Clock ⌄</b> menu`. Feature names that are also labels, such as Board Sync and Board history, are bold every
time. A widget's name is bold only when it's the thing to tap.

Leave plain: headings, the questions, tiles, table cells, captions, alt text, keys such as Ctrl+V, signs on their own
(▶, ‹, ›, ⌄, +), and things with no printed label, such as the Widget Picker, a window, or the title bar. Bold text is a
step bolder and darker than the words around it (`--ui-ink`).

## For IT

- The screenshots come from this checkout of 21Board, served on this computer. Nothing reaches YouTube, Vimeo, or
  Google. 21Sketch and 21DocCam are fetched from their sites. Weather gets the tests' saved answers, so
  nothing reaches Open-Meteo or the National Weather Service.
- Mini Browser shows a made-up website, `work/sites/planets.html`, at a `.example` address. Nothing reaches a real one.
- Noise Meter hears a stand-in microphone, a steady tone each scene sets. Every board has one, as a classroom device
  does, so the Widget Picker shows its tile.
- 21DocCam films `work/worksheet.png`. To change that picture, run `work/worksheet.py` (Python with Pillow), then make
  5 frames at 5 fps and gzip them:
  `ffmpeg -loop 1 -i worksheet.png -frames:v 5 -r 5 -pix_fmt yuvj420p -f yuv4mpegpipe worksheet.y4m && gzip -9 worksheet.y4m`.
