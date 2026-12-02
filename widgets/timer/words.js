// Timer: every word it shows, in English, Spanish, Russian, and Ukrainian.
// window: inside the window. It follows the window's language.
// board: menu rows and the title bar. English for now.
// Change any text in quotes. Keep {n} and {time} as they are. Rules: docs/TRANSLATING.md.
Board21.words({
  window: {
    'chip.min': { note: 'Preset buttons 1m, 2m, 3m, 5m, 10m, and 15m. They show while the timer is set. The m means minutes. In English, also the choices 1m, 2m, and 5m under Warning in the menu.', max: 6, fill: { n: '15' },
      en: '{n}m',
      es: '{n} min',
      ru: '{n} мин',
      uk: '{n} хв' },
    'chip.label': { note: 'Screen reader name of a preset button. Counts are 1, 2, 3, 5, 10, and 15.',
      en: { one: '{n} minute', other: '{n} minutes' },
      es: { one: '{n} minuto', other: '{n} minutos' },
      ru: { one: '{n} минута', few: '{n} минуты', many: '{n} минут', other: '{n} минуты' },
      uk: { one: '{n} хвилина', few: '{n} хвилини', many: '{n} хвилин', other: '{n} хвилини' } },

    plus: { note: 'Screen reader name of the +1:00 button, one of the three big buttons.',
      en: 'Add one minute',
      es: 'Sumar un minuto',
      ru: 'Добавить минуту',
      uk: 'Додати хвилину' },
    resume: { note: 'The main button while the timer is paused partway, and its screen reader name. The time goes on from where it stopped. Glossary: resume.',
      en: 'Resume',
      es: 'Reanudar',
      ru: 'Продолжить',
      uk: 'Продовжити' },
    startOver: { note: 'The main button at time’s up, and its screen reader name. It runs the same time again. Where it has no room, the button shows ▶ alone. Glossary: start over.',
      en: 'Start over',
      es: 'Empezar de nuevo',
      ru: 'Начать заново',
      uk: 'Почати знову' },

    almost: { note: 'Screen readers only, as the warning starts. The time, not a task, is nearly up. Glossary: almost done.',
      en: 'Almost done',
      es: 'Queda poco tiempo',
      ru: 'Осталось немного',
      uk: 'Залишилося трохи' },
    paused: { note: 'Screen readers only, when the timer stops partway. The state, never the button. Glossary: running; paused.',
      en: 'Paused',
      es: 'En pausa',
      ru: 'На паузе',
      uk: 'На паузі' },
    running: { note: 'Screen readers only, when the timer starts. Glossary: running; paused.',
      en: 'Running',
      es: 'En marcha',
      ru: 'Идёт',
      uk: 'Триває' },
    timesUp: { note: 'Shown big with a bell in place of the time when the time is up. It may take two lines. Screen readers hear it then too. Glossary: time’s up.',
      en: 'Time’s up!',
      es: '¡Se acabó el tiempo!',
      ru: 'Время вышло!',
      uk: 'Час сплив!' },

    type: { note: 'Screen reader name of the dial pad button after the presets. It opens a keypad to type any time, such as 7 3 0 for 7:30. Glossary: type.',
      en: 'Type a time',
      es: 'Escribir el tiempo',
      ru: 'Написать время',
      uk: 'Написати час' },
    'key.del': { note: 'Screen reader name of the ⌫ key on the keypad. It takes back the last digit typed.',
      en: 'Delete',
      es: 'Borrar',
      ru: 'Стереть',
      uk: 'Стерти' },
    endsAt: { note: 'Shown small under the time while it runs, when End time is on in the menu. {time} is the time of day it ends, such as 10:42 AM, written the window’s way.', fill: { time: '10:42 AM' },
      en: 'Ends at {time}',
      es: 'Termina: {time}',
      ru: 'Закончится: {time}',
      uk: 'Закінчиться: {time}' }
  },
  board: {
    'title.timesUp': { note: 'Title bar when the time is up. The title bar pulses then.', en: 'Time’s up' },
    'title.warn': { note: 'Title bar in the warning minutes, when time is almost up.', en: 'Almost done' },
    'title.running': { note: 'Title bar while it counts down.', en: 'Running' },
    'title.paused': { note: 'Title bar when it stops partway.', en: 'Paused' },

    'menu.undo': { note: 'Menu row. Takes back the last change to the time, such as a preset, Reset, or +1:00. Greyed when there is nothing to undo.', en: 'Undo' },
    'menu.minus': { note: 'Menu row. Takes one minute off the time. Shows only with more than a minute left. It was the −1:00 button.', en: 'Subtract one minute' },
    'menu.endTime': { note: 'Menu row with a check. While the timer runs, the time of day it ends shows under it, such as Ends at 10:42 AM. Off at first.', en: 'End time' },

    sound: { note: 'Menu row that opens the alarm sounds beside the menu. The chosen sound shows at its right. At time’s up the sound rings for 30 seconds.', en: 'Sound' },
    'sound.beep': { note: 'Rows beside Sound, from Beep to Alarm, are the alarm sounds. Picking one plays it.', en: 'Beep' },
    'sound.chime': { en: 'Chime' },
    'sound.bell': { en: 'Bell' },
    'sound.marimba': { note: 'The instrument.', en: 'Marimba' },
    'sound.gentle': { note: 'A soft, slow sound.', en: 'Gentle' },
    'sound.alarm': { note: 'A loud, buzzing sound.', en: 'Alarm' },
    'sound.off': { note: 'Menu row. No sound at the end.', en: 'No sound' },
    'sound.test': { note: 'Row beside Sound, while a sound is picked. Plays it once.', en: 'Play sound' },

    warn: { note: 'Menu heading over the warning choices: Off, 1m, 2m, and 5m. Also the row’s name for screen readers. In its last minutes the timer turns amber.', en: 'Warning' },
    'warn.off': { note: 'A choice under Warning, three letters at most. No warning.', en: 'Off' },
    'warn.sound': { note: 'Menu row under Warning. When checked, a soft tone plays as the warning starts. Off at first. Shows only while a warning and a sound are picked.', en: 'Warning sound' }
  },
  dynamic: ['sound.']
});
// Common words used here (edit them in sdk/board21.js):
// b21.start  Start | Iniciar | Старт | Старт
// b21.pause  Pause | Pausar | Пауза | Пауза
// b21.reset  Reset | Restablecer | Сбросить | Скинути
