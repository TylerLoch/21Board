// Calendar: every word it shows, in English, Spanish, Russian, and Ukrainian.
// window: inside the window. It follows the window's language.
// board: menu rows. English for now.
// The month, the days of the week, and each day's name come from the browser, in the window's language.
// Change any text in quotes. Rules: docs/TRANSLATING.md.
Board21.words({
  window: {
    prev: { note: 'Screen reader name of the ‹ button. It shows the month before.',
      en: 'Previous month',
      es: 'Mes anterior',
      ru: 'Предыдущий месяц',
      uk: 'Попередній місяць' },
    next: { note: 'Screen reader name of the › button. It shows the month after.',
      en: 'Next month',
      es: 'Mes siguiente',
      ru: 'Следующий месяц',
      uk: 'Наступний місяць' }
  },
  board: {
    weekStart: { note: 'Menu heading over Sunday and Monday. It picks the first day of each row.', en: 'Week starts on' },
    'weekStart.sun': { note: 'Menu row with a check under Week starts on. The default.', en: 'Sunday' },
    'weekStart.mon': { note: 'Menu row with a check under Week starts on.', en: 'Monday' }
  }
});
// Common words used here (edit them in sdk/board21.js):
// b21.today  Today | Hoy | Сегодня | Сьогодні
