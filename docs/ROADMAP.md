# Future upgrades

Major changes kept for later. None is scheduled. Each needs its own design before work starts, and each
touches the SDK, Board Sync, or every widget, so it's bigger than one widget's release.

## Pinned widgets

Done:
- Pin a window with a name. It opens from the top of the Widget Picker, on any page, with everything in it.
- Every window of a pin shows the same. Board Sync, Board history, and backups keep pins.
- Settings › Pinned renames and unpins. Unpin keeps what's inside, in its window or in Settings for 30 days.
- Any number of pins. Once the widgets are down to two rows, Pinned scrolls.

Next:
- A Player’s History shared by all its windows, pinned or not.
- Finding a closed window that isn't pinned, and telling Board Sync's copies apart.

Dropped: naming a window without pinning it. Pin covers it.

## The Player

Done:
- Videos, Google Slides, and pictures in one window.
- Saved Picture windows open as Players, with their pictures.
- PDFs, with big page buttons and a swipe. Up to 10 MB they travel like pictures. A bigger one stays on its device.
- Google Docs, Sheets, Drawings, and Forms from their links, with Text size. Any other Drive file from its link.
- A `.gdoc`, `.gsheet`, `.gslides`, or `.gdraw` file opens as its link.

Next:
- More sources in the row under the link box.
- Check PDFs and Google files on a classroom Chromebook, an iPad, and a panel, signed in to a school account.

## Noise Meter

In Developer mode only until it's ready for teachers.

Done:
- How loud the room is, as a Level, a Face, or a Dial, against a goal set by voice level or by hand.
- It hears voices more than fans, and learns the room's quiet by itself.
- Set to room…, a soft sound when the room turns too loud, and a tile only on devices with a microphone.
- Records nothing. Only its settings save and sync.

Next:
- Try it in real classrooms with Show numbers. Tune the goals, and when Set to room… says Still too loud.
- See if a long steady sound, such as an alarm, confuses it there. If the class is talking when the sound stops, the
  talking counts as quiet until they hush.

Later ideas:
- Stars, a night sky that earns a star for every quiet minute.
- Calm sea, water that rises over a band as the room gets loud.
- Sensitivity, Low, Medium, or High.
- Follow Noise Meter, so a Traffic Light shows its level.

## 21Board in other languages

Done:
- The SDK reads each widget's words table, with plurals, and shows dates in the window's language. Numbers stay in
  English form.
- Every widget but the district apps has its words in English, Spanish, Russian, and Ukrainian.
- Each switches from its window menu. Settings sets the language new windows start in.
- One font, Inter, draws all four languages.
- The board's own words are in all four languages. They show in English for now.

Next:
- A Board language setting in Settings, beside the widget language.
- Right-to-left languages, such as Arabic and Urdu, once a school needs one. Each needs a new font and mirrored
  windows.

## 21Board apps

Done:
- 21Timer, Weather, Calculator, Picker, and Carrots as apps of their own, with the title bar, the tab or the strip,
  Settings on the back, a mini window, and themes.

Next:
- Open as app in the board's window menu.
- Moving a widget's work between the board and its app.
- The list and Settings in the window's language.
- More widgets as apps.

## Students' devices

Next:
- Students join the board from their own devices with a QR code.
- Only after a design review and a privacy review.
