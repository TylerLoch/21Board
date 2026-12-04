The Calculator's manual, with the real Calculator to try.

Build it with `node docs/calculator-manual/build.js`, then check it with `node docs/calculator-manual/check.js`.

Publish `dist/page.html` to https://claude.ai/artifact/8p3dg4r8xSduSD2DmNVjXB. It has no other files.

## Bold

Words a teacher finds on screen are bold, exactly as the screen shows them: buttons, menus with their ⌄, menu rows,
values, and messages. Bold replaces the quote marks around a message. A path keeps its › plain:
`<b>Calculator ⌄</b> › <b>Answers</b>`. Feature names that are also labels, such as History and Board Sync, are bold
every time. A widget's name is bold only when it's the thing to tap.

Leave plain: headings, the menu list's terms, table cells, captions, keys such as Ctrl+V, the Calculator's keys and
signs (÷ × − + = and %), what a teacher types (2 + 3 × 4), and things with no printed label, such as the ‹ button, a
window, or the title bar. What the Calculator shows back, such as an answer line, is bold when the page quotes it as it
appears. Bold text is a step bolder and darker than the words around it (`--ui-ink`). The page's own labels, such as Try
and the parts drawing, keep their look.
