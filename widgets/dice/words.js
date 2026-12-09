// Dice: every word it shows, in English, Spanish, Russian, and Ukrainian.
// window: inside the window. It follows the window's language.
// board: menu rows. All four languages, shown in English for now.
// Change any text in quotes. Keep {values} and {sum} as they are. Rules: docs/TRANSLATING.md.
Board21.words({
  window: {
    'tray.hint': { note: 'Shows only when a mouse rests on the dice, so it is usually the teacher who reads it. Tapping the dice rolls them, as the Roll button does.',
      en: 'Tap to roll',
      es: 'Toca para lanzar',
      ru: 'Нажмите, чтобы бросить',
      uk: 'Натисніть, щоб кинути' },
    'die.rolling': { note: 'Screen reader name of each die while it tumbles. A die that has landed is called by its number.',
      en: 'Rolling',
      es: 'Rodando',
      ru: 'Катится',
      uk: 'Котиться' },
    roll: { note: 'The button under the dice. It rolls them all. A verb. It shares one small row with the total, such as = 12.', max: 10,
      en: 'Roll',
      es: 'Lanzar',
      ru: 'Бросить',
      uk: 'Кинути' },

    'say.rolled': { note: 'Screen reader, after one die lands. {values} is its number, such as 4.',
      en: 'Rolled {values}',
      es: 'Salió {values}',
      ru: 'Выпало: {values}',
      uk: 'Випало: {values}' },
    'say.rolledTotal': { note: 'Screen reader, after two to six dice land. {values} is their numbers with commas, such as 3, 5. {sum} is what they add up to.',
      en: 'Rolled {values}. Total {sum}',
      es: 'Salieron {values}. Suma: {sum}',
      ru: 'Выпало: {values}. Сумма: {sum}',
      uk: 'Випало: {values}. Сума: {sum}' }
  },
  board: {
    'menu.count': { note: 'Menu heading over a row of choices from 1 to 6. A screen reader also names that row with it.',
      en: 'Number of dice',
      es: 'Número de dados',
      ru: 'Количество кубиков',
      uk: 'Кількість кубиків' },
    'menu.total': { note: 'Menu row with a check. It shows the sum beside the Roll button.',
      en: 'Show total',
      es: 'Mostrar la suma',
      ru: 'Показывать сумму',
      uk: 'Показувати суму' }
  }
});
