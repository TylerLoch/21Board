# Translating 21Board

For translators and reviewers. Each widget's words are in its `words.js`, with all four languages side by side. The
common words, such as Start and Reset, are in `sdk/board21.js`. The words around a widget running as its own app are
in `sdk/app-words.js`. The board's own words are in `board-words.js`. Menus, title bars, and the board's own words show English for now,
but they're translated too.

Use the words in [GLOSSARY.md](GLOSSARY.md). They're the ones CCSD21 uses. CCSD21's localization guide is the standard
behind the rules on this page.

## What to change

Change only the text in quotes for your language. Never change a key, `{n}`, a `note`, or the English.

```js
    plus: { note: 'Screen reader name of the +1:00 button, one of the three big buttons.',
      en: 'Add one minute',
      es: 'Sumar un minuto',
      ru: 'Добавить минуту',
      uk: 'Додати хвилину' },
```

Type ’ for an apostrophe. A straight `'` ends the text early.

## Plurals

A row with a count has a form for each kind of number. 21Board writes decimals the English way, with a point.

| | one: 1 | few: 2 | many: 5 | one: 21 | other: 1.5 |
| --- | --- | --- | --- | --- | --- |
| Russian | 1 минута | 2 минуты | 5 минут | 21 минута | 1.5 минуты |
| Ukrainian | 1 хвилина | 2 хвилини | 5 хвилин | 21 хвилина | 1.5 хвилини |

Spanish and English have `one` and `other`: 1 minuto, 2 minutos, 21 minutos, and 1.5 minutos. Spanish may add `many`,
for exact millions.

The Sheet's Hint column says which counts take each form:

| Form | Counts |
| --- | --- |
| one | 1. Russian and Ukrainian: 1, 21, 31. |
| few | 2-4, 22-24 |
| many | 0, 5-20, 25-30. Spanish: 1000000. |
| other | Every other count. Russian and Ukrainian: 1.5. |

In Russian and Ukrainian, `one` takes 21, 31, and 41 too. So a `one` form never has a plural word, such as все or
усі, or a pronoun for one thing, such as её or її. Read every row with `{n}` at 0, 1, 2, 5, 11, and 21.

## Placeholders

Words in braces, such as `{n}` and `{name}`, are filled in when the words show. Keep each one as it is. Move it
where your language needs it.

When a row's note says its count is the hour, Spanish can say a la 1 and a las 3. Ukrainian says об 11, so some of
those rows have a second row for 11 o'clock.

## Who reads it

| Who reads | Spanish | Russian | Ukrainian |
| --- | --- | --- | --- |
| One student | tú | ты | ти |
| The whole class | ustedes | вы | ви |
| The teacher only, `to: 'teacher'` | tú, with buttons in the infinitive | вы, or no "you" at all | ви, or no "you" at all |

## Spanish

- US Spanish with Mexican words: computadora, celular, pizarrón, jugo, el clima, and maestro.
- Mexican school words: kínder, plumón, chamarra, lonchera, refrigerio, estampa, resbaladilla, and hacer fila.
- Search words pair northern and central Mexican words, such as carro and coche, or almuerzo and lonche.
- Buttons in the infinitive: Iniciar, Pausar, and Restablecer.
- Sentence case, never Title Case.
- Open questions with ¿ and exclamations with ¡.
- A time in numbers ends with a.m. or p.m. In words it ends with de la madrugada, de la mañana, de la tarde, or
  de la noche.
- Before an hour, la for 1 and las for the rest: a la 1:05 and a las 3:05.
- Never "excitado". Use "emocionado".
- Never "coger". Use "tomar", "elegir", or "agarrar".
- A feeling a student picks for themselves shows no gender: Con sueño, Enojo, and Ganas de jugar.
- Never "tonto", in any form. It means dumb. Use "juguetón" for silly everywhere else.

## Russian

- Always write ё, as in жёлтый, зелёный, and всё.
- Students are учащиеся, ученики, or дети. Never студенты, which means college students.
- A feeling a student picks for themselves shows no gender. Use a noun or a present-tense verb, such as Спокойствие
  or Болею.
- Silly is Дурачусь. Never Балуюсь, which sounds like misbehaving.
- A day off is Занятий нет. A drill is тренировка, never учебная тревога.
- No past tense with a student's name. Use the present tense or a colon: Побеждает {name}, Выбрано: {names}.
- The time of day in words: утра, дня, вечера, and ночи.

## Ukrainian

- Ukrainian words, never Russian ones in Ukrainian letters: зараз, тиждень, хвилина, їдальня, and Скинути.
- Students are учні, учениці, or діти. Never студенти, which means college students.
- A feeling a student picks for themselves shows no gender. Use a noun or a present-tense verb, such as Спокій or
  Хворію.
- Follow the 2019 Правопис. Write мінівікно and вебсайт with no hyphen, проєкт with є, and стикер and фрисбі with и.
- Choose у or в, and і or й, by the sounds around them, as in картинок у віджеті and покажи й розкажи. Never put й
  before я, ю, є, or ї.
- Before an hour, об for 11 and о for the rest: об 11:30 and о 8:00.
- In widgets, games, and timers, never use тривога, евакуація, вибух, or бомба. Many students know them from air-raid
  alerts. A drill is тренування. Worried is хвилювання.
- No ы, э, ъ, or ё.
- The apostrophe is ’, as in п’ятниця.
- Never call a child by a typed name. Ukrainian would change the name's ending.
- The time of day in words: ранку, дня, вечора, and ночі.

## Length

- `max` is the most characters a spot holds, in every language.
- Choose short words a K-2 student can read aloud.
- Never cut a word to fit. The layout makes room for it.

## Check your work

1. Run `node tools/words.js`. It names each problem with its file and line.
2. Open the Timer in Russian at <https://tylerloch.github.io/21Board/widgets/timer/index.html#b21-bare&b21-lang=ru>.
   For another widget, change `timer` to its folder. For another language, change `ru` to `es` or `uk`. Read every
   word at the window's smallest size. On the board, tap the window's name ⌄, then Language.

**For IT.** `node tools/words.js` names each new word written in board.js. Give it a row in board-words.js.
tools/words-left.json stays empty. A board row that only looks like a list to the comma check takes `noList: true`.
It lets one “and” or “or” through in each form, such as “To leave, restart the device or ask your school’s IT.”

## The Sheet

Reviewers who don't edit files use the Google Sheet
["21Board words"](https://docs.google.com/spreadsheets/d/107RhnGYFn33v23lR9u0lvW4Zh0ePw5TJz60BoHrne-U/edit), with a tab
for each widget, eight for the board's own words, and one for the Symbol Picker's School words. Edit your language's cell, tick OK, and add a comment if
you like. The words files stay the source. Edits come back to them on request.

**For IT.** `node tools/words.js --sheet timer` prints the Timer's tab. `node tools/words.js --apply edits.tsv`
brings a tab's edits back, and names any word changed in both places. tests/words.js has cases for the Clock's Time in
words, the Calculator's problems read aloud, Weather's sentences, the Calendar's sentences, and Board Sync's times. If
your edit breaks one, change it to match.

## Adding a language

For developers. A new language is mostly words: about 1,500 strings for the windows, some 4,200 words. One agent
drafts each, a second checks it, then people review it in the Sheet. The board's own words show in English for now,
so they can wait.

1. **The SDK.** In the Words region of `sdk/board21.js`, add the code to `LANGS`, with an entry in `LOCALES`, `NAMES`,
   `IN_ENGLISH`, and `FORMS`. `FORMS` takes the forms `new Intl.PluralRules(locale).resolvedOptions().pluralCategories`
   gives.
2. **Every other copy.** Run `node tests/words.js`. Its check, one list of languages, names each copy of the list, its
   maps, and its counts by file and line. They're in the board, the app host, the Symbol Picker, the dev window, the
   tools, the registry, the widgets' manifests, and the docs.
3. **The words.** Give the language a column in every words table, the common words, `sdk/app-words.js`, the School
   words, and the Calendar's CCSD21 days off. `node tools/words.js` names each row without it. Give it a column in
   GLOSSARY.md, and a `look.lang.<code>` row in `board-words.js` for Settings. `node tools/emoji.js <folder>` builds
   the emoji names from emojibase-data, if it has the language.
4. **Its rules.** Add a section to this page: who reads it, and how to say "you" to each. Then teach
   `tools/words.js` its rules: the letters it never uses, and the words never to use. Decide whether the
   Calculator's comma key means a decimal point, and how dates say the time of day.
5. **Fonts.** Inter draws Latin, Greek, and Cyrillic letters. tests/words.js names any letter a table needs that Inter
   lacks. Check the Calculator's italic *of* and the Notes fonts too. Any other script needs a new font.
6. **The Sheet.** Bring back its pending edits first. Then add the language's column and its OK column, and export every
   tab again with `--sheet`. Each row's Hash covers every language.
7. **Layout.** Check the welcome's row of languages. The dev window's every-language command opens four windows, two
   by two, so it needs room for one more. Check every widget at many sizes.
8. **Docs.** CLAUDE.md's Languages, README.md, WIDGET-SDK.md, and AI-PROMPT.md name the four languages.

Right-to-left languages, such as Arabic and Urdu, aren't supported yet. See [ROADMAP.md](ROADMAP.md).
