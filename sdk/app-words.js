// 21Board apps: every word a widget's own app shows around it, in English, Spanish, Russian, and Ukrainian.
// window: inside the window. It follows the window's language.
// board: the list, Settings, and messages. All four languages, shown in English for now.
// Change any text in quotes. Keep {name} as it is. Rules: docs/TRANSLATING.md.
Board21.words({
  window: {
    'pip.away': { note: 'Shown in the app\'s window, under its icon, while the widget is in the mini window. The class may read it from across the room. No "you". Ukrainian joins міні to the next word (2019 spelling rules, § 35). Russian keeps the hyphen.',
      en: 'In the mini window',
      es: 'En la miniventana',
      ru: 'В мини-окне',
      uk: 'У мінівікні' },
    'pip.back': { note: 'Button under pip.away. Brings the widget back from the mini window. A verb, as the glossary\'s show (button).', max: 16,
      en: 'Show here',
      es: 'Mostrar aquí',
      ru: 'Показать здесь',
      uk: 'Показати тут' }
  },
  board: {
    menu: { note: 'Tooltip on the app\'s name ⌄, which opens the list. The board\'s windows say the same.', en: 'Window menu' },
    settings: { note: 'The last row of the list, and the title of the back. Turns the app over to every other setting. An app with nothing else in its list opens it from its name ⌄, which screen readers then call 21Timer Settings.', max: 16, en: 'Settings' },
    done: { note: 'Button at the top of Settings. Turns the app back over. As the common word Done (glossary: done).', max: 12, en: 'Done' },
    back: { note: 'Button with ‹ at the top of the Language and Theme pages. Goes back to Settings (glossary: back).', max: 10, en: 'Back' },
    language: { note: 'Row on Settings that opens the four languages, and that page\'s title. The window\'s language (glossary: language).', max: 14, en: 'Language' },
    theme: { note: 'Row on Settings that opens Auto, Light, Dark, and the accent colors, and that page\'s title (glossary: theme).', max: 14, en: 'Theme' },
    'theme.auto': { note: 'One of three choices under Theme. Light or dark, as the device is set. The board\'s Settings says Auto too.', max: 11, en: 'Auto' },
    'theme.light': { note: 'One of three choices under Theme. ru and uk agree with тема.', max: 11, en: 'Light' },
    'theme.dark': { note: 'One of three choices under Theme. ru and uk agree with тема.', max: 11, en: 'Dark' },
    color: { note: 'Heading over six color circles on the Theme page. The color of the buttons and the title bar\'s tint. The board\'s Settings calls it Accent color.', max: 18, en: 'Accent color' },
    'color.blue': { note: 'Screen reader name of a color circle (glossary: blue).', en: 'Blue' },
    'color.purple': { note: 'Screen reader name of a color circle.', en: 'Purple' },
    'color.red': { note: 'Screen reader name of a color circle. A deep pinkish red, the board\'s Rose. es Rosa would read as pink.', en: 'Rose' },
    'color.orange': { note: 'Screen reader name of a color circle.', en: 'Orange' },
    'color.green': { note: 'Screen reader name of a color circle (glossary: green).', en: 'Green' },
    'color.slate': { note: 'Screen reader name of a color circle. A blue gray, mostly gray. In ru and uk the main color comes last: сине-серый, синьо-сірий.', en: 'Slate' },
    pip: { note: 'Row in the list. Puts the widget in a small window on top of every other window (picture in picture). Tyler\'s name for it. The glossary\'s picture row has Imagen dentro de imagen for the feature. Ukrainian joins міні to the next word, as in pip.away.', max: 16, en: 'Mini window' },
    install: { note: 'Row on Settings. Adds the app to the device, so it opens on its own. A verb.', max: 14, en: 'Install' },
    update: { note: 'Row on Settings, and the button in update.ready\'s message. Starts the app again on the new version. A verb.', max: 14, en: 'Update' },
    'update.ready': { note: 'Message with Update beside it, for 20 seconds. {name} is the app\'s name, such as 21Timer. The board says the same of itself.', fill: { name: 'Name Picker' }, en: 'A new version of {name} is ready.' },
    reset: { note: 'The last row on Settings, in red. Asks first, then clears this window (glossary: reset).', max: 16, en: 'Reset…' },
    'reset.ask': { note: 'The question before Reset clears the window. {name} is the app\'s name. The board asks the same.', fill: { name: 'Name Picker' }, en: 'Reset {name}?' },
    'reset.what': { note: 'Line under the question. The board\'s own words. Spanish speaks to the teacher as tú. Russian and Ukrainian don\'t say "you".', en: 'This clears everything you did in this window.' },
    'reset.yes': { note: 'The red button that clears the window (glossary: reset).', max: 14, en: 'Reset' },
    cancel: { note: 'Button that closes the question and changes nothing (glossary: cancel). Reset’s question closes any message with Undo first. So the two never show together, and uk keeps Скасувати.', max: 12, en: 'Cancel' },
    'reset.done': { note: 'Message after Reset, with Undo for 15 seconds. {name} is the app\'s name. The board says the same. ru and uk use a colon so the name needs no ending.', fill: { name: 'Name Picker' }, en: '{name} was reset.' },
    cleared: { note: 'Message after a row that erases work at once, such as the Calculator\'s Clear history, with Undo for 15 seconds (glossary: clear).', en: 'Cleared.' },
    undo: { note: 'Button in the messages after Reset and after Clear history. Puts the work back (glossary: undo).', max: 12, en: 'Undo' },
    notSaved: { note: 'Message when the device can\'t store the window\'s work. The app tries again every 5 seconds. es says “we try again”. So do ru and uk.', en: 'Not saved yet. Trying again.' },
    notStored: { note: 'Message once when the device\'s storage is blocked or doesn\'t answer. The work lasts until the window closes, so it says to leave it open, as the board says of itself.', en: 'This window isn’t being saved. Leave it open to keep your work.' }
  },
  dynamic: ['theme.', 'color.']
});
