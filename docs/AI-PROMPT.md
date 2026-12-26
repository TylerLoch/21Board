# Building a widget with an AI tool

Make your own 21Board widget by describing it to an AI tool such as Gemini Canvas, ChatGPT, or Claude.
Attach the full prompt as a file, or paste one of the prompts below, then describe your widget. The tool
writes one HTML file, and its preview shows the widget in a real 21Board window, the **dev window**.

- [How to use the prompt](#how-to-use-the-prompt)
- [Describing your widget](#describing-your-widget)
- [The full prompt](#the-full-prompt) (best results)
- [The short prompt](#the-short-prompt) (for a quick idea)

---

## How to use the prompt

1. **Start a new chat** in your AI tool, in the mode that previews web pages. In Gemini, use *Canvas* and turn
   *Thinking level* to *Medium* or higher.
2. **Attach the prompt.** Download [21Board-AI-prompt.md](21Board-AI-prompt.md), the full prompt on its own, and
   attach it to the chat. Or paste a prompt from this page with the copy button at the top right of its box. Then
   **describe your widget** (see the next section) and send it.
3. **Look at the preview.** It shows the widget in the dev window: the real 21Board window with its title
   bar, resize handles, and window menu (⌄). Try it the way a class would:
   - drag a corner to make the window as small as it goes, then *Zoom to fill* from the window menu;
   - switch *Light* to *Dark* in the dev window's toolbar, and try **−** / **+** (the size of windows and
     menus);
   - use the window menu's items, and open a second window (⋯ ▸ *Open another window*);
   - *Data*: change the saved content and *Send as a change from another tab*, to check that the widget
     keeps up when the board is open on the smartboard and a laptop at once.
4. **Fix problems.** Open *Checks* in the dev window's toolbar. Each problem has **Copy fix request**. Paste
   it into the chat as your next message. Errors from the widget show in red under *Events*. Copy them into
   the chat too. Ask for changes in plain words, one or two at a time: "make the names bigger", "add a menu
   item to hide the score". The tool gives the whole file back each time.
5. **Put it on your board.** Save the file as `something.html`. Most tools have a download or copy
   button. In 21Board, turn on **Settings → Advanced → Developer mode**. Under **Test a widget**, tap
   **Upload file…** and pick the file. This works on Chromebooks, Chrome on Windows and Mac, and iPad Safari.
   The widget opens in a window named *Your Widget (test)*. To see a new version, upload the file again.
   - A test widget stays **on that device only**. It isn't in exports, templates, Board history, the
     Google Drive folder, or the copy in Chrome. Another device shows *Widget not installed* for it.
   - To share a widget with everyone, send it to the 21Board team. In the dev window, ⋯ ▸
     **Copy for 21Board** copies the file and the entry they need.

**If the tool writes a mock or fallback for the SDK,** ask it to take it out: "The 21Board SDK is public and
works in your preview. Remove the Board21 mock and use the SDK directly."

**If the preview shows nothing** or says `Board21 is not defined`, the tool's preview may not load the
21Board SDK. Paste the HTML into the **widget lab**, `sdk/lab.html` on any 21Board site, such as
<https://boardapp.ccsd21.org/sdk/lab.html>. Tap **Try it**. It's the same dev window, with the same Checks.

**The SDK address.** The prompts load the SDK from 21Board's copy on GitHub Pages,
`tylerloch.github.io/21Board`. Some previews, such as Gemini Canvas, can't load it from
`boardapp.ccsd21.org`. Inside 21Board the address doesn't matter. *Upload file…* puts in the board's own
copy, and *Copy for 21Board* points it at the `widgets/` folder.

---

## Describing your widget

Say, in a few sentences:

- **Who uses it and how**: students tapping it at the smartboard, the teacher at a laptop, or both.
- **The main thing on screen** and **the one main button** ("a big name in the middle and a *Pick a name*
  button").
- **What the teacher sets up**, and where ("the teacher types the list of jobs in an edit view").
- **What it should remember**, and whether any of it is about students, such as names or scores. Those
  stay out of shared templates.
- **Options for the window menu** ("Sound on/off", "Show the score", "Start over").
- **Grade level and words**: "for kindergarten: pictures and very few words".

For example:

> A "Classroom Jobs" widget. The teacher types the jobs and the students' names in an edit view. On the
> board, each job shows as a big card with the student's name. One button, *Rotate*, moves everyone to
> the next job. Window menu: *Edit jobs and names…*, *Show pictures* (on/off). Names are about students.

---

## The full prompt

Covers everything: saving, the window menu, window size and room for a settings view, dragging, light and
dark, and how 21Board's own widgets look and behave. It ends with a checklist the tool goes through before
answering.

````markdown
# Build a 21Board widget

Write a **21Board widget**: one small web page that runs in a window on a classroom smartboard,
Chromebook, or iPad, for K–8 teachers and students. 21Board gives it a window the teacher can move,
resize, and close, saves its data on the device, and keeps every open copy of the board in sync. Build
the widget I describe in my message. If I haven't described one, ask me what it should do.

## Hard rules

- We need **one plain HTML file** (no React, JSX, TypeScript, libraries, or build step). `<!DOCTYPE html>`
  is the very first line, then `<html lang="en">`. The SDK sets `lang` to the window's language as it runs.
- In `<head>`, right after `<meta charset="utf-8">`, the first script must be exactly
  `<script src="https://tylerloch.github.io/21Board/sdk/board21.js"></script>` (no async, defer, or type=module).
- That address is public, and the SDK works in your preview. There it runs the widget in a real 21Board
  window, with everything the board gives it. Use `Board21` directly. Write no mock, stub, or fallback for
  it, and don't check that it loaded. If your preview says `Board21 is not defined`, it blocked the SDK.
  Tell me in one line and leave the code as it is.
- The next line is a manifest:
  `<script type="application/json" id="board21-widget">{"id":"my-widget","name":"My Widget","version":"1.0.0","languages":["en","es","ru","uk"],"window":{"width":400,"height":300,"minWidth":240,"minHeight":180}}</script>`.
  Replace "my-widget" and "My Widget" with my widget's name.
  - The id is lowercase letters, digits, and dashes. Strict JSON: no comments, no trailing commas.
  - You may add `"description"` (one short sentence for teachers) and `"color"` (a `#hex` for its tile),
    and change the `window` sizes and keys to suit the widget (see *Window size*).
- Then the words table (see **Four languages**), `<meta name="viewport" content="width=device-width,
  initial-scale=1">`, a `<title>` with the widget's name, one `<style>`, the markup, and one `<script>` at the
  end of `<body>`.
- **No network at all**: no Tailwind or other CDNs, no web fonts, no external images, no `fetch`. Draw
  pictures with inline SVG, CSS, or emoji. Write no `http://` or `https://` address anywhere in your own
  script code, not even the SVG namespace (inline `<svg>` markup doesn't need `xmlns`; for
  `createElementNS` take it from an `<svg>` in the page: `svgEl.namespaceURI`).
- **No storage of your own**: never use localStorage, sessionStorage, IndexedDB, or cookies, and don't
  name them in comments either (the checks look for the words). Save only with `Board21.save` /
  `Board21.saveConfig`.
- **Four languages.** Every word the widget shows goes in one words table, right after the manifest:
  `<script>Board21.words({ window: { … }, board: { … } });</script>`. Each `window` row has `en`, `es`
  (US Spanish, Mexican words), `ru`, and `uk` side by side. `board` rows are for menu rows, the title bar, and
  toasts. They take all four languages too, and show English for now. Show words with `Board21.t('key')` in the
  window and `Board21.ui('key')` in the menu, the title bar, and toasts. Start, Pause, Reset, Cancel, Today, Done,
  and Now are ready-made as `b21.start`, `b21.pause`, `b21.reset`, `b21.cancel`, `b21.today`, `b21.done`, and
  `b21.now`. Use them with no row of your own. Type ’ for an apostrophe. A straight `'` ends the text early. Keep
  `"languages"` in the manifest, or the window gets no Language row. Never use a translation service. Never build
  a sentence from pieces in code: give each sentence its own row, with `{name}` for what goes in it.
- **Numbers in English form** in every language, with a point for decimals. Show dates and times with
  `Board21.format.date(date, options)`, never with the device's language.
- No `alert()`, `confirm()`, or `prompt()` (nor functions of your own with those names): show messages and
  "Are you sure?" inside the widget. No `autofocus` and no `.focus()` on load (it pops up the on-screen
  keyboard); focus a text box only after the tap that opened it.

## Skeleton (follow its shape)

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script src="https://tylerloch.github.io/21Board/sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"my-widget","name":"My Widget","version":"1.0.0","languages":["en","es","ru","uk"],"window":{"width":400,"height":300,"minWidth":240,"minHeight":180}}</script>
<script>
Board21.words({
  window: {
    next: { note: 'The big button. Shows the next one.', en: 'Next', es: 'Siguiente', ru: 'Далее', uk: 'Далі' }
  },
  board: {
    edit: { note: 'Menu row. Opens the editor.', en: 'Edit…', es: 'Editar…', ru: 'Изменить…', uk: 'Змінити…' },
    big: { note: 'Menu row. Bigger text.', en: 'Big text', es: 'Texto grande', ru: 'Крупный текст', uk: 'Великий текст' }
  }
});
</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>My Widget</title>
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; }
  body { background: var(--b21-bg); color: var(--b21-text); font-family: var(--b21-font);
         touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  input, textarea { user-select: text; -webkit-user-select: text; font: inherit; }  /* iPad types only in selectable boxes */
  .view { position: absolute; inset: 0; display: none; flex-direction: column; box-sizing: border-box;
          gap: clamp(6px, 2vmin, 14px); padding: clamp(8px, 3vmin, 20px); }
  .view.on { display: flex; }
  .stage { flex: 1; min-height: 0; display: grid; place-items: center; text-align: center;
           border-radius: 16px; background: var(--b21-surface); box-shadow: inset 0 0 0 1px var(--b21-border); }
  .big { font-size: min(13vw, 24vh); font-weight: 800; line-height: 1.05; }
  .fit { white-space: nowrap; min-width: 0; max-width: 100%; }  /* one line, shrunk by fitAll() to fit */
  button { font: inherit; font-weight: 650; min-height: 48px; padding: 0 clamp(12px, 4vmin, 28px); border: 0;
           border-radius: 999px; background: var(--b21-surface-2); color: var(--b21-text); cursor: pointer; }
  button.primary { background: var(--b21-accent); color: var(--b21-on-accent);  /* grows with the window too */
                   font-size: clamp(17px, 5vmin, 40px); min-height: max(48px, 1.8em); padding: 0 1.2em; }
</style>
</head>
<body>
  <section class="view" id="use"> … the stage and ONE big primary button, such as <button class="primary" id="next" data-t="next">Next</button> … </section>
  <section class="view" id="edit"> … the editor … <button class="primary" id="done" data-t="b21.done">Done</button></section>
<script>
  let state = { items: [] };    // content (the work)   -> Board21.save
  let config = { big: false };  // preferences          -> Board21.saveConfig
  // Saved values can come from an imported file: check every field, fall back to defaults.
  const readState = d => ({ items: Array.isArray(d && d.items) ? d.items.filter(x => typeof x === 'string').slice(0, 200) : [] });
  const readConfig = c => ({ big: !!(c && c.big === true) });

  function render() { /* set textContent / attributes / classes (never innerHTML with saved text), then fitAll() */ }
  // Shrink a long word in a .fit box to fit rather than cut it off; never below 14px.
  function fitAll() {
    document.querySelectorAll('.fit').forEach(el => {
      el.style.fontSize = '';
      if (el.scrollWidth > el.clientWidth) el.style.fontSize = Math.max(14, parseFloat(getComputedStyle(el).fontSize) * el.clientWidth / el.scrollWidth * 0.97) + 'px';
    });
  }
  addEventListener('resize', fitAll);
  function setMenu() {
    Board21.menu.set([{ id: 'edit', label: Board21.ui('edit') }, { id: 'big', label: Board21.ui('big'), checked: config.big }]);
  }
  Board21.on('menu', id => { /* change state or config, save it, render(), setMenu() */ });
  Board21.on('data', d => { state = readState(d); render(); setMenu(); });  // the menu can depend on content too
  Board21.on('config', c => { config = readConfig(c); render(); setMenu(); });

  async function start() {
    const ctx = await Board21.ready();
    state = readState(ctx.data);
    config = readConfig(ctx.config);
    render(); setMenu();
  }
  start();
</script>
</body>
</html>
```

## Saving: content and config

- Start with `const ctx = await Board21.ready()` and draw from `ctx.data` and `ctx.config` (both `null`
  the first time).
- **Content**, `Board21.save(state)`: the work (names, scores, answers, text, timer state).
  **Config**, `Board21.saveConfig(cfg)`: preferences (mode, colors, options). Teachers share boards as
  templates, which keep config and leave content out, so **anything that names, scores, or records a
  student is content, never config.** Setup that names no student (job titles, word lists, categories)
  can go in config, so a shared template keeps it; content then refers to those items by a stable id,
  not by position.
- The window menu's *Reset…* clears both and reloads the widget at its manifest size: `start()` sees
  `ctx.data` and `ctx.config` as `null` again, as the first time.
- Save the whole small JSON object whenever it changes. No need to await: 21Board batches writes, skips
  unchanged ones, and retries by itself. Keep it to kilobytes.
- Handle `Board21.on('data', d => …)` and `Board21.on('config', c => …)` by re-rendering from the value
  given: the board can be open in several tabs (smartboard and teacher laptop), and an import or an earlier
  version can replace it. Your own `save()` / `saveConfig()` never come back as events. If a text box is
  being typed in, update it only if its value differs (for a box read as a list, one name per line,
  compare the lists, not the raw text), and keep the cursor.
- **Check what you load**: `ctx.data`, `ctx.config`, and both events can come from a file someone
  imported. Check every field's type and range. Show text with `textContent` (or `setAttribute`),
  never `innerHTML`.
- **Times**: save wall-clock times (`endsAt: Date.now() + ms`), not ticking counters, and don't save on
  every tick. Every copy then shows the same countdown, even after a reload.
- A teacher can open the widget several times: each window has its own content and config
  (`ctx.instance` is 1, 2, 3…). Nothing to do for this.

## Window menu

Settings and rarely used commands go in the window's menu (the ⌄ beside the widget's name), above the
board's own *Zoom to fill*, *Reset…*, and *Close*. Set it with `Board21.menu.set([...])`, react in
`Board21.on('menu', id => …)`. Every label with words comes from your words table, with `Board21.ui('key')`.

- `{ id: 'edit', label: Board21.ui('edit') }`: a command.
- `{ id: 'norepeat', label: Board21.ui('norepeat'), checked: true }`: a checkmark item (`checked: false` shows it
  unchecked). Use one per option, or a group of them for pick-one choices.
- `{ id: 'clear', label: Board21.ui('clear'), disabled: true }`, `{ separator: true }`, `{ heading: true, label: Board21.ui('size') }`.
- `{ label: Board21.ui('color'), swatches: [{ id: 'color:blue', label: Board21.ui('blue'), color: '#bfdbfe', checked: true }, …] }`:
  a row of up to 12 color circles; tapping one sends its id. Colors `#rgb` or `#rrggbb` only.
- `{ label: Board21.ui('size'), choices: [{ id: 'size:1', label: '1', checked: true }, …] }`: a row of up to 12 short
  choices, such as numbers, drawn like the swatches. A label shows up to 3 characters.
- `{ id: 'speed', label: Board21.ui('speed'), value: Board21.ui('fast'), sub: [ … ] }`: a row that opens a short list beside the menu, up to 16
  plain rows, lines, and headings. Tapping one sends its id.
- `value: Board21.ui('fast')`: short grey text at the right of any row.
- At most **24 items** (a row of swatches or choices, or a submenu row, counts as one). Every command and checkmark item
  has its own id.
  Short labels. Icons are optional. Each is an inline `<svg>` of paths and shapes, with no text or styles. A
  widget uploaded as a file shows none.
- **Call `menu.set()` again whenever a checkmark, label, or disabled state changes** (not on every tick).
- By default, a tap on a checkmark item, a swatch, or a choice keeps the menu open, and it shows the new state. A
  command or a label ending in "…" closes it. Add `keepOpen: false` to any other item that should close it, or
  `keepOpen: true` to a command teachers tap again and again.

## Window size

Sizes are the window's content area, without its 40px title bar, in the same px as `ctx.window` and
`await Board21.window.getInfo()`: `{ width, height, x, y, maximized, focused, zoom, corners }`. `zoom` is how much
bigger the board draws the window. A canvas uses `devicePixelRatio × zoom` pixels per CSS px to stay sharp, capped at
about 3. Treat a missing `zoom` as 1. `corners` is sent while the window fills the board, and to any other window the
board's own buttons sit over: `{ left, right, height }`, how far they reach into its bottom corners, in CSS px.
`corners.top` does the same for the screen shade's pull tabs or the padlocks in its top corners, down from the top of
your content. Keep your buttons out of them.

- **Manifest `window`**: `width`, `height` (the size it opens at), `minWidth`, `minHeight` (the smallest
  it can be: the widget must still work there), and optionally `maxWidth`, `maxHeight`, `aspectRatio`
  (a number or `"16:9"`: a fixed shape, e.g. `1` for a dial), `"resizable": false`,
  `"dragFromContent": false` (see *Dragging*).
- **The teacher owns the size.** Never resize on load or by yourself. Change it only after a tap.
- **A bigger view for a while** (settings, an editor): when it opens, `Board21.window.setMinSize(560, 460)`
  (room for the editor's fixed parts and about 5 list rows; a longer list scrolls inside); when it
  closes, `Board21.window.setMinSize(null, null)`. The window grows to at
  least that size (never beyond the board) without changing its saved size, then goes back to the
  manifest's minimum and the teacher's own size by itself. If the teacher moves or resizes it while it
  is bigger, it keeps that. A reload shows the normal size again.
- **A lasting change of size** (the teacher picks a layout that needs another shape):
  `Board21.window.setSize(w, h)`. It is fitted to the min/max sizes, shape, and the board, keeps its
  top-left corner where it can (it may move to stay on the board and out of other windows' way), stops
  the window from filling the board, and is saved with the board (kept after a reload, the same in every
  tab). So skip it when `Board21.context.window.maximized`. To undo it later, first keep
  `await Board21.window.getInfo()` and set that `width`/`height` back, unless the size has changed since
  (the teacher resized it).
- `Board21.window.setAspectRatio(16 / 9)` (or `null`) changes the shape lock, e.g. per mode. Add
  `{ extra: 36 }` for a bar of fixed height under the shape. `setMaxSize(w, h)` (`null` removes it);
  `setResizable(false)` hides the resize grips. `setBottomBar(36)` keeps the resize handles off a row of buttons along
  the bottom.
- `setMinSize`, `setMaxSize`, `setAspectRatio`, `setResizable`, `setDragFromContent`, `setBottomBar`, `setTitle`,
  and the menu last until the widget reloads: set them again in `start()` from config and state.
- **While the window fills the board**, the board's own buttons cover its bottom corners: ▦ on each side, and the
  clock beside one in full screen. Center the main button and any bottom row of buttons, and keep them out of
  `corners` (see `getInfo()` above).
- `Board21.window.maximize()` / `restore()`: *Zoom to fill* and *Zoom back out*. The window menu already
  offers both, so use them only for a widget's own "Present" button. `focus()` and `close()` also exist.
- Lay out with CSS so a resize needs no code beyond the skeleton's `fitAll()`.
  `Board21.on('resize', info => …)` is for redrawing a `<canvas>` or switching to a compact layout.
  `Board21.context.window` always holds the current size.

## Status, attention, messages, events

- `Board21.window.setTitle(Board21.ui('running'))`: a word or two after the widget's name in the title bar (`''`
  clears it; hidden in narrow windows).
- `Board21.window.requestAttention()`: pulses the title bar, e.g. when a timer ends.
- `Board21.editing(true)` when an edit view opens, before its first save, and `Board21.editing(false)` when it's done, after
  its last. A second screen showing the same board keeps the window as it was until then. Not for taps.
- `Board21.toast(Board21.ui('copied'))`: a short message at the bottom of the board. Use rarely.
- `const emoji = await Board21.pickEmoji({ value: item.emoji, title: Board21.t('emoji'), search: item.name })`: 21Board's
  Symbol Picker, from your own button. Pass the item's name as `search` when it has one, so emoji like it show first. It
  resolves with the emoji, or one of the teacher's own images as a short string, or `null` when closed. Save it as it is,
  show it with `Board21.drawEmoji(el, emoji)`, and check saved ones with `Board21.isEmoji(value)`. Never build an emoji list of
  your own. `await Board21.suggestEmoji(name)` gives the emoji for a typed name, or `null`.
- `Board21.on('theme', (theme, palette) => …)`: the CSS variables are already updated; redraw only
  canvases (take colors from `palette` or `getComputedStyle`).
- `Board21.on('focus' | 'blur', …)`: the window was selected or deselected. **`blur` also fires when the
  teacher taps the empty board while the window stays in view**: never pause, hide, or stop on blur.
- `Board21.on('beforeclose', () => …)`: save anything not yet saved, right away (no awaiting).
- Useful context: `ctx.instance`; `ctx.window`; `ctx.theme` (`'light'`/`'dark'`); `ctx.palette`
  (the variables' colors, for canvas); `ctx.language` (`'en'`, `'es'`, `'ru'`, or `'uk'`: the window's
  language); dates with `Board21.format.date(d, { weekday: 'long' })`, and numbers always in English form;
  `ctx.kiosk` (a locked-down Chromebook: links can't open new windows, so hide them); `ctx.devMode`
  (Developer mode is on: extra details may show).
- `Board21.context.locked` and `Board21.on('lock', locked => …)`: hold back editing while the board is locked.

## Dragging

The teacher can move the window by dragging anywhere inside it; a tap is still a tap.

- The widget needs drags or typing everywhere (drawing, a text editor, sorting by dragging): set
  `"dragFromContent": false` in the manifest's `window`.
- One area needs drags (a sketch pad, a slider made of divs): put `data-b21-nodrag` on it. Text boxes,
  selects, range sliders, and `<canvas>` never move the window anyway.
- It depends on the view: `Board21.window.setDragFromContent(false)` while the editor shows, `true` when
  it closes.
- Update buttons in place (text, attributes, classes); don't rebuild them with `innerHTML` on every
  change: a button replaced under a finger loses the tap.

## Look and feel

- **Readable from the back of the classroom**: the main thing is big and bold and grows with the window
  (`min(13vw, 24vh)`, `clamp(…, …vmin, …)`). Secondary text in `var(--b21-muted)`. No text under 14px.
- **One obvious main action**: a big accent button that grows with the window too (`button.primary`).
  Other buttons are quieter (`--b21-surface-2`).
- **Settings and rarely used commands in the window menu; editing in its own view** with a clear *Done*
  button, so the main view stays clean for students (a small, quiet *Edit* button on it is fine). Save
  edits as they're typed.
- **An empty state that says what to do**, with the button that does it ("Add names to get started").
- **Works from the minimum size to the whole board**: the main view never scrolls or cuts off text (an
  editor's long list may scroll inside). Flex/grid with `min-height: 0`, %, `vmin`, `clamp()`; size text
  in a grid of cards by the card (`.card { container-type: size }`, `font-size: min(18cqw, 40cqh)`);
  a long word in a `.fit` box, which shrinks it; extras hidden in tiny windows
  (`@media (max-height: 220px)`). Set a limit on how many items it takes, and pick
  `minWidth`/`minHeight` so that many still read well.
- **Calm colors from the variables**, so light and dark mode and the teacher's accent color just work:
  `--b21-bg`, `--b21-surface`, `--b21-surface-2`, `--b21-text`, `--b21-muted`, `--b21-border`,
  `--b21-accent`, `--b21-on-accent`, `--b21-accent-soft`, `--b21-danger`, `--b21-success`,
  `--b21-warning`, `--b21-font`, `--b21-radius`. Any color of your own gets a dark version under
  `[data-b21-theme="dark"]`. Strong colors only for meaning (done, warning) or a theme the teacher picks.
- **The board's font**: `--b21-font` starts with Inter, which comes with 21Board and has every letter in all four
  languages. Give `button`, `input`, `textarea`, and `select` `font: inherit`, as the skeleton does. A resize event
  comes once the font has loaded, so the skeleton's `fitAll()` fits text again by itself. Give numbers that tick
  `font-variant-numeric: tabular-nums`.
- **Touch first**: tap targets at least 48px, no hover-only controls, `touch-action: manipulation`, no
  double-tap or long-press-only actions.
- **Motion**: short and purposeful. While Reduce motion is on, `<html>` has `data-b21-motion="less"`, every
  animation ends at once, and no transition runs. Style a calm version under `[data-b21-motion="less"]`, with
  `!important` on an animation that should still play, and check `Board21.lessMotion` before moving anything from
  script.
- **Sound on at first**, with a checkmark menu item to turn it off, saved in config. Make it with the
  Web Audio API (no sound files), and create the `AudioContext` on a tap: browsers block sound before one.
  A timer's end sound is on at first. Its warning sound is off.
- Plain, short, friendly words a K–8 student or busy teacher understands. No jargon. English lists of three or more
  take the Oxford comma. Spanish, Russian, and Ukrainian lists don't.

## Before you answer, check

- [ ] `<!DOCTYPE html>` first; the SDK tag exactly as given, the first script, right after `<meta charset="utf-8">`; the manifest next, valid JSON, its id and name replaced, `languages` lists all four.
- [ ] `Board21` used directly, with no mock, stub, or fallback.
- [ ] No address, CDN, font, image, or fetch from the Internet; no `http(s)://` in your own script code; no localStorage, sessionStorage, IndexedDB, or cookies (not even in comments); no alert/confirm/prompt; no autofocus; no React.
- [ ] `const ctx = await Board21.ready()`; draws from `ctx.data` / `ctx.config`; `data` and `config` handlers re-render and call `setMenu()`.
- [ ] Anything about a student saved with `save()`, preferences with `saveConfig()`; loaded values checked; saved text shown with `textContent`.
- [ ] Menu: at most 24 items, each with its own id, swatches `#hex` and choices of 3 characters or fewer (at most 12 per row); `menu.set()` called again when state changes.
- [ ] Words: every word in the table, each row in `en`, `es`, `ru`, and `uk`, `board` rows too; shown with `Board21.t`, `Board21.ui`, or `data-t`; every plural form; no words saved in content or config.
- [ ] Works and reads well at `minWidth` × `minHeight` with the most items (no text under 14px) and when it fills the board (no buttons in the bottom corners, or in the top ones while the board is locked), in light and dark; only an editor's list scrolls; 48px tap targets.
- [ ] Typing, drawing, or dragging areas: `dragFromContent: false`, `data-b21-nodrag`, or `setDragFromContent`.
- [ ] A bigger editor uses `setMinSize(…)` and `setMinSize(null, null)`; `setSize` only after a tap and never when maximized.

## Your answer

Output the **whole file in one code block** (marked `html`): nothing left out, no "…" or "rest unchanged". After
it, at most three short lines on how to use the widget. When I ask for a change, output the whole file
again.
````

---

## The short prompt

The essentials only, for trying out an idea. For a widget you will keep, use the full prompt.

````markdown
Build the widget I describe below as a 21Board widget (a window on a K–8 classroom smartboard). We need **one plain HTML file** (no React, no build step), starting with `<!DOCTYPE html>`. In `<head>`, right after `<meta charset="utf-8">`, the first script must be exactly `<script src="https://tylerloch.github.io/21Board/sdk/board21.js"></script>` (no async, defer, or type=module). That address is public, and the SDK works in your preview, where it runs the widget in a real 21Board window. Use `Board21` directly, with no mock, stub, or fallback.

The next line is a manifest:
`<script type="application/json" id="board21-widget">{"id":"my-widget","name":"My Widget","version":"1.0.0","languages":["en","es","ru","uk"],"window":{"width":400,"height":300,"minWidth":240,"minHeight":180}}</script>`.
Replace "my-widget" and "My Widget" with my widget's name. Add `"dragFromContent":false` to `window` only if the whole widget is for typing, drawing, or dragging. For one area that needs drags, put `data-b21-nodrag` on it.

Put every word the widget shows in `Board21.words({ window: {…}, board: {…} })` right after the manifest. Write each
window row in English, Spanish (US, Mexican words), Russian, and Ukrainian, and show it with `Board21.t('key')`. Write menu
rows and the title bar in all four languages too, and show them with `Board21.ui('key')`. They show English for now. Keep `"languages"` in the manifest.

Start with `const ctx = await Board21.ready()` and draw from `ctx.data`. Save content with `Board21.save(state)` and preferences with `Board21.saveConfig(cfg)`; anything about students (names, scores) is content, never config. Handle `Board21.on('data', …)` and `Board21.on('config', …)` by re-rendering from the value given and setting the menu again (your own saves don't come back as events). Check the type of every loaded field and show text with `textContent`, never `innerHTML`. Save timers as wall-clock times (`endsAt`). Never use localStorage, sessionStorage, IndexedDB, or cookies (don't even name them in comments).

Put settings and rarely used commands in the window menu with `Board21.menu.set([...])` (at most 24 items, each with an id; `checked: true/false` for options; `#hex` colors only; call it again when state changes) and react in `Board21.on('menu', id => …)`. Do editing in a separate view with a Done button: while it shows, call `Board21.window.setMinSize(w, h)` for room and `setDragFromContent(false)`; when done, `setMinSize(null, null)` and `setDragFromContent(true)`. Never resize the window on load. Use `Board21.window.setTitle(Board21.ui('…'))` for status and `requestAttention()` when a timer ends. Don't pause anything on `blur`.

Style with plain CSS using `var(--b21-bg)`, `--b21-surface`, `--b21-surface-2`, `--b21-text`, `--b21-muted`, `--b21-border`, `--b21-accent`, `--b21-on-accent`, `--b21-font` (they switch for dark mode). Give `button`, `input`, `textarea`, and `select` `font: inherit`, so they use the board's font too. Big, bold, kid-readable text that grows with the window (`min(13vw, 24vh)`), one obvious main button that grows with the window too (`font-size: clamp(17px, 5vmin, 40px)`), and an empty state that says what to do. When the window fills the board, the board's own buttons cover its bottom corners, so center the main button.
Make NO network requests: no Tailwind or other CDNs, no web fonts, no external images, no `http(s)://` in scripts. Fill the window (`html, body {margin:0; height:100%; overflow:hidden}`) with flex/grid and %/vmin so it works at every size without scrolling (an editor's long list may scroll), with no text under 14px. Tap targets at least 48px. No alert/confirm/prompt or autofocus.
Output the whole file in one code block.
````
