// Notes: every word it shows, in English, Spanish, Russian, and Ukrainian.
// window: inside the window. It follows the window's language.
// board: menu rows. All four languages, shown in English for now.
// The words a teacher types are never translated.
// Change any text in quotes. Rules: docs/TRANSLATING.md.
Board21.words({
  window: {
    'note.view': { note: 'Screen reader name of the note while it shows its words. A tap on it starts typing. It speaks to the one who types, usually the teacher, sometimes a student.',
      en: 'Note. Tap to edit.',
      es: 'Nota. Toca para editar.',
      ru: 'Заметка. Нажмите, чтобы изменить.',
      uk: 'Нотатка. Натисніть, щоб змінити.' },
    'note.edit': { note: 'Screen reader name of the note while someone types in it.',
      en: 'Note',
      es: 'Nota',
      ru: 'Заметка',
      uk: 'Нотатка' },
    placeholder: { note: 'Faint words in an empty note, until someone types. The class sees them. They speak to the one who types, usually the teacher, sometimes a student. The words grow or shrink to fill the note, so longer words just show smaller.',
      en: 'Type a note…',
      es: 'Escribe una nota…',
      ru: 'Напишите заметку…',
      uk: 'Напишіть нотатку…' },

    cleared: { note: 'Shows for 20 seconds at the bottom of the note after Clear note in the menu, beside the Undo button. One line in a small dark bar. In a small note, Undo moves under it.', max: 18,
      en: 'Note cleared.',
      es: 'Nota borrada.',
      ru: 'Заметка очищена.',
      uk: 'Нотатку очищено.' },
    undo: { note: 'Button beside Note cleared. It puts the words back in the note.', max: 12,
      en: 'Undo',
      es: 'Deshacer',
      ru: 'Отменить',
      uk: 'Скасувати' }
  },
  board: {
    theme: { note: 'Menu heading over the three looks a note can have.', en: 'Theme' },
    'theme.sticky': { note: 'Menu row with a check and a picture. A colored paper note, the default.', en: 'Sticky note' },
    'theme.chalkboard': { note: 'Menu row with a check and a picture. Chalk letters on a green board.', en: 'Chalkboard' },
    'theme.whiteboard': { note: 'Menu row with a check and a picture. Marker letters on a white board.', en: 'Whiteboard' },

    'swatches.sticky': { note: 'Menu heading over the paper colors in the Sticky note look. A screen reader also names the row of colors with it.', en: 'Paper color' },
    'swatches.chalkboard': { note: 'Menu heading over the chalk colors in the Chalkboard look. A screen reader also names the row of colors with it.', en: 'Chalk color' },
    'swatches.whiteboard': { note: 'Menu heading over the marker colors in the Whiteboard look. A screen reader also names the row of colors with it.', en: 'Marker color' },

    'color.yellow': { note: 'The names of the color swatches, from Yellow to Red. One word each. The heading above says what they color.', en: 'Yellow' },
    'color.pink': { en: 'Pink' },
    'color.blue': { en: 'Blue' },
    'color.green': { en: 'Green' },
    'color.purple': { en: 'Purple' },
    'color.plain': { note: 'No paper color. The note takes the board’s own background.', en: 'Plain' },
    'color.white': { en: 'White' },
    'color.orange': { en: 'Orange' },
    'color.black': { en: 'Black' },
    'color.red': { en: 'Red' },

    fit: { note: 'Menu row with a check. The words grow or shrink to fill the note. On at first.', en: 'Fit text' },
    bigger: { note: 'Menu row. Makes the words a step larger, and turns Fit text off.', en: 'Larger text' },
    smaller: { note: 'Menu row. Makes the words a step smaller, and turns Fit text off.', en: 'Smaller text' },

    clear: { note: 'Menu row. Empties the note. Undo in the note puts the words back.', en: 'Clear note' }
  },
  dynamic: ['theme.', 'swatches.', 'color.']
});
