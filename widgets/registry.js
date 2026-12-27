/*
 * 21Board — Widget registry
 * ===========================
 * This file is the single list of every widget that ships with 21Board.
 * It is loaded by BOTH the board (index.html) and the service worker (sw.js),
 * so anything listed in a widget's `files` array is automatically cached for
 * offline use.
 *
 * To add a widget:
 *   1. Put it in its own folder:  widgets/<id>/index.html  (id = lowercase, a-z 0-9 -)
 *   2. Add an entry below.
 *   3. Bump VERSION in sw.js and run `node tools/release.js`, so installed copies pick up the change.
 *
 * Field reference (see docs/WIDGET-SDK.md for details):
 *   id           Unique, stable id. NEVER change it after release: saved data is keyed by it.
 *   name         Shown in the Widget Picker and in the window title bar.
 *   description  The tile's tooltip in the Widget Picker. One short sentence that starts with a verb.
 *   sortAs       Optional. The Widget Picker sorts the tile by this instead of its name, such as to list a copy beside
 *                the widget it copies.
 *   version      The widget's own version string.
 *   entry        Path of the page loaded into the window's iframe.
 *   files        Every file the widget needs, so it works offline (entry included).
 *   languages    The languages the widget's words table has, English first: ['en', 'es', 'ru', 'uk']. Gives its windows
 *                the Language row. Leave it out until the table has every language.
 *   icon         Inline SVG (24x24 viewBox, stroke icons render white on `color`).
 *   color        Tile color in the Widget Picker.
 *   window       Default window behavior. Sizes are the CONTENT area in CSS px
 *                (the title bar is added on top).
 *                  width, height       default content size
 *                  minWidth, minHeight minimum content size
 *                  maxWidth, maxHeight optional maximum content size
 *                  aspectRatio         optional width/height lock for the content area
 *                  resizable           false to disable resize grips
 *                  dragFromContent     false if the widget needs drags itself (typing or selecting
 *                                      text, drawing...): then it moves by its title bar or with
 *                                      two fingers. Default true: drag from anywhere inside.
 *   permissions  Browser features the iframe may use, e.g. ["microphone"].
 *   needs        Optional. 'microphone': the Widget Picker shows the tile only on a device that lists one (an iPad
 *                always). A window that arrives another way still opens, and says there's no microphone.
 *   app          Optional. The widget also runs as an app of its own, at widgets/<id>/app/, which tools/apps.js
 *                writes from this entry. name: the app's name, if not the widget's. menu: where its name ⌄ goes when
 *                it has no title bar to draw in, 'tab' (a small tab over the top edge) or 'strip' (a slim bar above
 *                the widget). first: the menu rows that show in the app's first menu, as the menus Sheet's App menu
 *                column marks them, by id. An id's start brings every checked row that has it: recent, for Carrots'
 *                recent:volcano. Every other row goes in its Settings. pip: true where Mini window helps. undo:
 *                menu rows that erase work at once, so the app offers Undo after them. switches: id starts whose
 *                checked rows are always switches, never one choice. See sdk/app.js and README, "21Board apps".
 *   devOnly      true = only listed when Developer mode is on (Settings).
 *   single       true = one window only. The Widget Picker brings it to the front, or opens it again, instead
 *                of opening a second one. Adding a file's windows skips it when the board already has one.
 *   several      true = opened several times side by side. A new window opens at most half the board wide, and the
 *                first one in the left half where three don't fit across.
 *   clash        'later' = when two devices change the same window at once, Board Sync keeps the later change.
 *                Use it when the content is only a setting, such as a timer's time. Otherwise both are kept, one as a copy.
 *   typed        Optional. The config keys that hold the teacher's own words, such as a question. A Blank template
 *                leaves them out. Better: keep typed words in the content, which a template never has.
 *   external     true = one of the district's own apps, loaded from its own site. `entry` is its https address
 *                and `files` is empty. The app keeps its own work, and its own offline copy once it has one.
 *                21Board saves only where its window is. No SDK. See README, "District apps".
 */
self.BOARD21_WIDGETS = [
  {
    id: 'timer',
    name: 'Timer',
    description: 'Count down with presets and an alarm.',
    version: '2.2.0',
    entry: 'widgets/timer/index.html',
    files: ['widgets/timer/index.html', 'widgets/timer/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    app: { name: '21Timer', menu: 'tab', first: ['undo', 'minus', 'endtime', 'warn'], pip: true },   // first mirrors the menus Sheet's App menu column.
    color: '#ef4444',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5"/><path d="M10 2.5h4"/><path d="M12 2.5V6"/><path d="M18.5 6.5l1.5-1.5"/></svg>',
    window: { width: 520, height: 360, minWidth: 300, minHeight: 240 },
    several: true,
    clash: 'later',
    permissions: []
  },
  {
    id: 'stopwatch',
    name: 'Stopwatch',
    description: 'Count up with laps and a class record.',
    version: '1.0.0',
    entry: 'widgets/stopwatch/index.html',
    files: ['widgets/stopwatch/index.html', 'widgets/stopwatch/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#57534e',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="7.5"/><path d="M12 14l3.2-3.2"/><rect x="9.5" y="1.8" width="5" height="2.6" rx="1" fill="currentColor" stroke="none"/><path d="M12 4.4v2.1"/><path d="M17.6 7.1l1.6-1.6"/><path d="M18.4 4.6l1.8 1.8"/><path d="M12 8.2v1.2M17.8 14h-1.2M12 19.8v-1.2M6.2 14h1.2"/></svg>',
    window: { width: 600, height: 380, minWidth: 280, minHeight: 200 },
    clash: 'later',   // its content is a run's state and the class's records, like a timer's time
    permissions: []
  },
  {
    id: 'task-timer',
    name: 'Task Timer',
    description: 'Count down a schedule of activities on a pie, with an alarm.',
    version: '2.0.0',
    entry: 'widgets/task-timer/index.html',
    files: ['widgets/task-timer/index.html', 'widgets/task-timer/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#155e75',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.5a8.5 8.5 0 0 1 8.5 8.5z" fill="currentColor"/><path d="M12 12l-6 6"/></svg>',
    window: { width: 560, height: 420, minWidth: 300, minHeight: 350 }, // its editor turns drags from inside off while open (setDragFromContent)
    permissions: []
  },
  {
    id: 'calendar',
    name: 'Calendar',
    description: 'See the month, mark days, and count down.',
    version: '2.0.0',
    entry: 'widgets/calendar/index.html',
    // Goes online only to read a calendar link a teacher adds (links.js): a Google link through Google's Calendar API with
    // the key in keys.json, which is never one of these files. Its CCSD21 dates come from widgets/ccsd21.js, shared
    // with Weather and listed in sw.js.
    files: ['widgets/calendar/index.html', 'widgets/calendar/words.js', 'widgets/calendar/cal-core.js', 'widgets/calendar/ics.js', 'widgets/calendar/links.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#db2777',
    icon: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/><rect x="13" y="13.5" width="4" height="3.5" rx="0.8" fill="currentColor" stroke="none"/></svg>',
    window: { width: 420, height: 440, minWidth: 220, minHeight: 200 },
    permissions: []
  },
  {
    id: 'clock',
    name: 'Clock',
    description: 'Show the time, analog or digital, and the date.',
    version: '2.0.0',
    entry: 'widgets/clock/index.html',
    files: ['widgets/clock/index.html', 'widgets/clock/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#2563eb',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    window: { width: 300, height: 300, minWidth: 140, minHeight: 140 },   // (the Clock sets its own shape lock for each mix)
    clash: 'later',   // its content is a set time and a mark, like a timer's time
    permissions: []
  },
  {
    id: 'notes',
    name: 'Notes',
    description: 'Write directions, reminders, or the day’s agenda.',
    version: '1.1.0',
    entry: 'widgets/notes/index.html',
    files: ['widgets/notes/index.html', 'widgets/notes/words.js', 'widgets/notes/fonts/CrayonLibre-21Board.woff2', 'widgets/notes/fonts/CrayonLibre-LICENSE.txt', 'widgets/notes/fonts/Excalifont-Regular.woff2', 'widgets/notes/fonts/Excalifont-OFL.txt'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#eab308',
    icon: '<svg viewBox="0 0 24 24"><path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/><path d="M8 9h8"/><path d="M8 13h4"/></svg>',
    window: { width: 320, height: 280, minWidth: 180, minHeight: 120, dragFromContent: false }, // typing: title bar or two fingers
    permissions: []
  },
  {
    id: 'todo',
    name: 'To Do',
    description: 'Make a list and check things off.',
    version: '1.0.0',
    entry: 'widgets/todo/index.html',
    files: ['widgets/todo/index.html', 'widgets/todo/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#4338ca',
    icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7" rx="1.8"/><path d="M4.9 7.6l1.5 1.5 2.6-3"/><path d="M13.5 7.5h7.5"/><rect x="3" y="13.5" width="7" height="7" rx="1.8"/><path d="M13.5 17h7.5"/></svg>',
    window: { width: 640, height: 480, minWidth: 320, minHeight: 260 },   // 320: smaller text keeps Homework and Прибирання whole. With Emoji symbols on, a word as long as Математика may break. Names type in place; editable text never starts a window drag
    clash: 'later',   // its content is a list and its checks: the later change wins, Board history keeps the other
    permissions: []
  },
  {
    id: 'name-picker',
    name: 'Picker',
    description: 'Pick names or anything else at random, or make groups and brackets.',
    version: '2.0.0',
    entry: 'widgets/name-picker/index.html',
    // (One file for each pick style, and for each of Versus's looks: the page loads them all.)
    files: ['widgets/name-picker/index.html', 'widgets/name-picker/style-bigname.js', 'widgets/name-picker/style-wheel.js', 'widgets/name-picker/style-spotlight.js', 'widgets/name-picker/style-lotto.js', 'widgets/name-picker/style-versus.js',
      'widgets/name-picker/vs-lightning.js', 'widgets/name-picker/vs-forged.js', 'widgets/name-picker/vs-crest.js', 'widgets/name-picker/vs-comic.js', 'widgets/name-picker/vs-flame.js',
      'widgets/name-picker/style-groups.js', 'widgets/name-picker/style-bracket.js', 'widgets/name-picker/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    app: { menu: 'tab', first: ['edit', 'absent', 'round'] },   // first mirrors the menus Sheet's App menu column.
    color: '#a855f7',
    icon: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 21v-1a7 7 0 0 1 11-5.7"/><path d="M17 14l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z"/></svg>',
    window: { width: 420, height: 320, minWidth: 260, minHeight: 200 },
    permissions: []
  },
  {
    id: 'first-then-board',
    name: 'First/Then',
    description: 'Pick a First card and a Then card, and mark each one done.',
    version: '2.0.0',
    entry: 'widgets/first-then-board/index.html',
    files: ['widgets/first-then-board/index.html', 'widgets/first-then-board/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#0d9488',
    icon: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="7.5" height="14" rx="1.8"/><rect x="14.5" y="5" width="7.5" height="14" rx="1.8"/><path d="M10.8 12h2.6"/><path d="M12 10.3l1.7 1.7-1.7 1.7"/><path d="M3.9 12.3l1.6 1.6 2.4-3"/></svg>',
    window: { width: 540, height: 360, minWidth: 280, minHeight: 200 }, // its card picker turns drags from inside off while open (setDragFromContent)
    permissions: []
  },
  {
    // Students' check-ins are its content: no clash, so Board Sync keeps both. Not single: each window keeps its own counts.
    id: 'zones-check-in',
    name: 'Zones',
    description: 'Check in on how your class feels.',
    version: '1.0.0',
    entry: 'widgets/zones-check-in/index.html',
    files: ['widgets/zones-check-in/index.html', 'widgets/zones-check-in/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#15803d',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="9.75" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="9.75" r="1.1" fill="currentColor" stroke="none"/></svg>',
    window: { width: 560, height: 420, minWidth: 260, minHeight: 220 },
    permissions: []
  },
  {
    // Students' votes, with the words they were cast for, are its content: no clash, so Board Sync keeps both. Not
    // single: each window keeps its own votes.
    id: 'this-or-that',
    name: 'This or That',
    description: 'Ask the class to pick one of two.',
    version: '1.0.0',
    entry: 'widgets/this-or-that/index.html',
    files: ['widgets/this-or-that/index.html', 'widgets/this-or-that/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#c2410c',
    icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/><path d="M5.6 15.5l1.9-6.5 1.9 6.5"/><path d="M6.3 13.3h2.4"/><path d="M14.8 9h1.9a1.6 1.6 0 0 1 0 3.2h-1.9zM14.8 12.2h2.2a1.65 1.65 0 0 1 0 3.3h-2.2z"/></svg>',
    window: { width: 540, height: 360, minWidth: 280, minHeight: 200 }, // Edit and Ideas grow the window while open (setMinSize)
    typed: ['question', 'a', 'b'],   // a template keeps the ready-made pair and the colors, not the teacher's question, words, and emoji
    permissions: []
  },
  {
    // A class goal, played as one of many modes, each in a file of its own (docs/DATA-FORMAT.md). Its content is the steps
    // so far, which can be tapped on two devices: the later change wins, and Board history keeps the other.
    id: 'carrots',
    name: 'Carrots',
    description: 'Cheer your class on to a goal.',
    version: '1.0.0',
    entry: 'widgets/carrots/index.html',
    // Each mode has two files, its code and its picture: one name here for both.
    files: ['widgets/carrots/index.html', 'widgets/carrots/words.js', 'widgets/carrots/list.js', 'widgets/carrots/carrots.js', 'widgets/carrots/screens.js', 'widgets/carrots/preview.html', 'widgets/carrots/kit.js',
      ...['aquarium', 'bedtime', 'big-sneeze', 'boss-fight', 'bridge', 'bubble-wrap', 'bunny-hop', 'carrot-on-a-stick',
        'carrot-patch', 'chain-reaction', 'class-stock', 'class-vs-me', 'clear-the-storm', 'coloring-page', 'constellation',
        'cow-balloons', 'decrypt', 'domino-run', 'dot-to-dot', 'egg-hatch', 'elevator', 'fancy-potato', 'final-drive',
        'firefly-jar', 'fog-of-war', 'frog-choir', 'frozen-surprise', 'garden', 'hippo-bath', 'hungry-blob', 'hungry-friend',
        'hungry-monster', 'ice-block', 'ice-cream-tower', 'installing', 'lantern-path', 'long-cat', 'magic-beanstalk', 'marble-jar',
        'marquee', 'moon', 'music-box', 'one-class-band', 'out-for-delivery', 'pebble-jar', 'peekaboo', 'penguin-slide', 'pinata',
        'pom-pom-jar', 'pull-the-carrot', 'quilt', 'rocket', 'skyline', 'snail', 'snake', 'sneak-past-the-dragon', 'snowball',
        'split-flap-secret', 'stained-glass', 'sticker-book', 'sunrise', 'the-drop', 'treasure-chest', 'tug-of-war', 'volcano',
        'wobbly-tower', 'zoom-out']
        .flatMap(k => ['widgets/carrots/modes/' + k + '.js', 'widgets/carrots/pics/' + k + '.webp'])],
    languages: ['en', 'es', 'ru', 'uk'],
    app: { menu: 'strip', first: ['choose', 'settings', 'startOver', 'recent'], undo: ['startOver'] },   // The strip: a tab would sit on what the class reads.
    color: '#0f766e',
    icon: '<svg viewBox="0 0 24 24"><path d="M8.8 8.8c1.9-1.9 4.9-2 6.7-.3 1.7 1.8 1.6 4.8-.3 6.7-2.7 2.7-6.9 4.7-12.2 5.7 1-5.3 3-9.4 5.8-12.1z"/><path d="M15.5 8.5l5-5"/><path d="M15.5 8.5c-1.2-1.9-1.2-4 0-6"/><path d="M15.5 8.5c1.9 1.2 4 1.2 6 0"/><path d="M8.7 11.3l2.1 2.1"/><path d="M6.7 15.4l1.7 1.7"/></svg>',
    window: { width: 560, height: 420, minWidth: 200, minHeight: 160 }, // its two screens grow the window while open (setMinSize)
    clash: 'later',
    typed: ['words'],   // a template keeps each mode's goal and options, not the words the teacher typed
    permissions: []
  },
  {
    // Dice, a coin, or a D20, picked in its menu. It was Dice and keeps Dice's id, so every Dice window opens as Chance.
    // Its content is the last throw and the coin's counts: the later change wins, and Board history keeps the other.
    id: 'dice',
    name: 'Chance',
    description: 'Roll dice, flip a coin, or roll a D20.',
    version: '2.0.0',
    entry: 'widgets/dice/index.html',
    files: ['widgets/dice/index.html', 'widgets/dice/words.js', 'widgets/dice/penny.js', 'widgets/dice/solid.js', 'widgets/dice/webgl.js', 'widgets/dice/canvas.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#a16207',
    icon: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    window: { width: 420, height: 380, minWidth: 200, minHeight: 160 },
    clash: 'later',
    permissions: []
  },
  {
    id: 'traffic-light',
    name: 'Traffic Light',
    description: 'Show voice levels or work time in red, yellow, and green.',
    version: '1.0.0',
    entry: 'widgets/traffic-light/index.html',
    files: ['widgets/traffic-light/index.html', 'widgets/traffic-light/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#27272a',
    icon: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/></svg>',
    window: { width: 170, height: 380, minWidth: 90, minHeight: 90 },   // (no shape lock: wider than tall, it turns sideways)
    clash: 'later',
    permissions: []
  },
  {
    // Measures how loud the room is, and keeps nothing: no sound, no recording, and no level is saved or synced. Its
    // settings sync like any widget's. One window, since two would only fight over the microphone.
    id: 'noise-meter',
    name: 'Noise Meter',
    description: 'Show how loud the room is.',
    version: '1.0.0',
    entry: 'widgets/noise-meter/index.html',
    files: ['widgets/noise-meter/index.html', 'widgets/noise-meter/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#4d7c0f',
    icon: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7.5v9M12 5v14M16 7.5v9M20 10v4" stroke-width="2.4"/></svg>',
    window: { width: 480, height: 360, minWidth: 160, minHeight: 120 },
    single: true,
    clash: 'later',
    permissions: ['microphone'],
    needs: 'microphone',
    devOnly: true   // (not ready for teachers yet: listed in Developer mode only, with the DEV tag. A window already on a
                    // board stays and works.)
  },
  {
    // Its window plays a video from another company's site, YouTube, Google Drive, or Vimeo, or Google Slides (README),
    // or shows a picture opened, pasted, or dropped (board.js section 15c opens one for each picture pasted or dropped
    // on the board). Its id is from when it played YouTube only, kept so saved boards and files still open it.
    id: 'youtube-player',
    name: 'Player',
    description: 'Show a video, a Google file, a picture, or a PDF.',
    version: '1.0.0',
    entry: 'widgets/youtube-player/index.html',
    files: ['widgets/youtube-player/index.html', 'widgets/youtube-player/video-links.js', 'widgets/youtube-player/live.js', 'widgets/site-live.js', 'widgets/youtube-player/words.js'],   // (the board loads video-links.js too)
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#b91c1c',
    icon: '<svg viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="19" height="15" rx="3.5"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>',
    // Picture's least size, 160 × 120, so a picture's window keeps its shape when it opens again, from a file too.
    // With a video, slides, or the link box, the widget raises it (Board21.window.setMinSize): YouTube's player must be
    // at least 200 × 200 px (kept for all four), more where the board draws the window smaller than its CSS size. No
    // shape lock: Shorts are tall. A deck locks it to 16:9 itself, plus Google's toolbar (Lock 16:9 shape). A picture
    // gives the window its own shape.
    window: { width: 480, height: 270, minWidth: 160, minHeight: 120 },
    clash: 'later',   // its content is which video, like a timer's time
    permissions: []
  },
  {
    // Shows a website a teacher picks, in a frame of its own, over https only and never 21Board's own pages (engine.js,
    // address). Only the bookmarks, the website opened, and its zoom or crop are saved. sites.js lists the ones that
    // refuse to open in a window. It reads links with the Player's video-links.js. Its least size is a crop's. With a
    // whole website, the widget raises it to 320 × 260 (Board21.window.setMinSize).
    id: 'mini-browser',
    name: 'Mini Browser',
    description: 'Open a website and keep your bookmarks.',
    version: '1.0.0',
    entry: 'widgets/mini-browser/index.html',
    files: ['widgets/mini-browser/index.html', 'widgets/mini-browser/words.js', 'widgets/mini-browser/engine.js', 'widgets/mini-browser/sites.js', 'widgets/mini-browser/helper.js', 'widgets/site-live.js', 'widgets/youtube-player/video-links.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    color: '#06b6d4',
    icon: '<svg viewBox="0 0 24 24"><rect x="2.25" y="3.75" width="19.5" height="16.5" rx="3.5"/><rect x="5.25" y="6.75" width="13.5" height="6" rx="3"/></svg>',
    window: { width: 1040, height: 700, minWidth: 200, minHeight: 120 },
    clash: 'later',   // a website opened on two devices is no clash worth a copy: the later change wins, with the bookmarks of both (Merge.joinMarks), and Board history keeps the other
    permissions: []
  },
  {
    // Teach's canvas and steps, its keys, and History drawn as Desmos draws its lines. Desmos's math, through its
    // engine (calc-engine.js, tested by tests/calc-engine.js).
    id: 'calculator',
    name: 'Calculator',
    description: 'Work out problems and show each step.',
    version: '1.0.0',
    entry: 'widgets/calculator/index.html',
    files: ['widgets/calculator/index.html', 'widgets/calculator/words.js', 'widgets/calculator/calc-engine.js', 'widgets/calculator/fonts/InterItalic-21Board.woff2', 'widgets/calculator/fonts/Inter-OFL.txt'],
    languages: ['en', 'es', 'ru', 'uk'],
    app: { menu: 'strip', first: ['canvas', 'history', 'steps', 'words', 'swap', 'hide', 'clear-history'], undo: ['clear-history'] },   // first mirrors the menus Sheet's App menu column. The strip: the tab would sit on Hide the answer.
    color: '#ea580c',
    icon: '<svg viewBox="0 0 24 24"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7v3h-7z"/><circle cx="9" cy="13.5" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="13.5" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="13.5" r=".9" fill="currentColor" stroke="none"/><circle cx="9" cy="17" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r=".9" fill="currentColor" stroke="none"/></svg>',
    // 900 × 600: the canvas beside the keys from the start, its problem big enough to read from the back of the room,
    // and keys 44 px or more on the screen of a 1366 × 768 Chromebook, where the board draws windows at 57%. Advanced
    // keys make the window taller to keep them so. History still fits beside them. At 280 × 400, the keys under a small
    // display are 44 px.
    window: { width: 900, height: 600, minWidth: 280, minHeight: 400 },
    clash: 'later',   // its content is scratch work, a problem and its History: the later change wins, Board history keeps the other
    permissions: []
  },
  {
    // Goes online for the weather: the forecast and air quality from Open-Meteo, and the weather right now, watches and
    // warnings from the National Weather Service (README, Weather). Offline, it shows the forecast saved in its window.
    // What to wear's school days come from widgets/ccsd21.js, shared with the Calendar and listed in sw.js.
    id: 'weather',
    name: 'Weather',
    description: 'See the weather and what to wear.',
    version: '1.0.0',
    entry: 'widgets/weather/index.html',
    files: ['widgets/weather/index.html', 'widgets/weather/words.js'],
    languages: ['en', 'es', 'ru', 'uk'],
    app: { menu: 'tab', first: ['date', 'place'], switches: ['show'] },   // first mirrors the menus Sheet's App menu column. Show's parts are switches.
    color: '#0395db',
    icon: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.8v1.4M2.8 9h1.4M4.6 4.6l1 1M13.4 4.6l-1 1"/><path d="M8.5 19.5h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1 3 3 0 0 0 .2 6z"/></svg>',
    window: { width: 480, height: 360, minWidth: 260, minHeight: 220 },
    clash: 'later',   // its content is the last forecast it saved, which changes by itself: the later one wins, Board history keeps the other
    permissions: []   // (never the device's location: a teacher searches for a town)
  },
  // The district's own apps, each from its own site (they keep their own work; see `external` above). Their pages
  // are another site's, so their windows move by the title bar only: dragFromContent false.
  {
    id: '21sketch',
    name: '21Sketch',
    description: 'Draw with the district’s whiteboard app.',
    entry: 'https://sketchapp.ccsd21.org/',
    files: [],
    color: '#312e81',
    icon: '<svg viewBox="0 0 24 24"><path d="M4.5 19.5l.8-4.3L15.6 4.9a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.8 18.7z"/><path d="M13.8 6.7l3.5 3.5"/><path d="M12.5 20.5h7"/></svg>',
    window: { width: 900, height: 560, minWidth: 520, minHeight: 360, dragFromContent: false }, // room for its two toolbars (taller than wide, it hides one)
    permissions: [],
    single: true,
    external: true
  },
  {
    id: '21doccam',
    name: '21DocCam',
    description: 'Show work with the district’s document camera app.',
    entry: 'https://doccamapp.ccsd21.org/',
    files: [],
    color: '#0e1130',
    icon: '<svg viewBox="0 0 24 24"><path d="M3 20.5h18"/><path d="M6.5 20.5V5h6.5"/><rect x="12.5" y="3.5" width="7" height="4.5" rx="1.3"/><path d="M16 8v1.8"/><path d="M11.5 20.5l1-3.5h7l1 3.5"/></svg>',
    window: { width: 720, height: 480, minWidth: 360, minHeight: 260, dragFromContent: false },
    permissions: ['camera'],
    single: true,
    external: true
  },
  {
    id: 'sdk-playground',
    name: 'SDK Playground',
    description: 'Try every SDK call with your own values.',
    version: '2.0.0',
    entry: 'widgets/sdk-playground/index.html',
    files: ['widgets/sdk-playground/index.html'],
    color: '#475569',
    icon: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/><path d="M13.5 4l-3 16"/></svg>',
    window: { width: 720, height: 520, minWidth: 320, minHeight: 260, dragFromContent: false },
    permissions: [],
    devOnly: true
  }
];
