# Glossary

The words CCSD21 uses in Spanish, Russian, and Ukrainian. The Spanish is US Spanish with Mexican words. For
everyone who writes or reviews 21Board's words tables. [TRANSLATING.md](TRANSLATING.md) says how.

The same 345 entries are in tools/glossary.json, which `node tools/words.js --glossary <id>` reads. Both come from
one list in tools/make-glossary.py. Change the list there, then run `python3 tools/make-glossary.py`.

How to read a row: the words to use on the board, in the form a widget shows them. "a; b" means two forms, such as
two genders, or a button and a plain word. Source codes are in the legend below. "—" means no CCSD21 or Amplify
document used the word, so the row is standard usage.

## What the district's documents show

**Sources read.** CCSD21's 2026-27 academic calendar in all four languages. The 2016-17 Parent-Student
Handbook in Spanish, Russian, and English (PDFs still on ccsd21.org). The Russian FY27 fee waiver letter.
Nine months of the 2023-24 Family Newsletter in English, Spanish, Russian, and Ukrainian (36 PDFs on Google
Drive). Two Amplify Desmos Math caregiver overviews in Spanish (grade 3 and grade 4, unit 4). EPA AirNow in
Spanish for air quality. Two non-CCSD21 Spanish Zones of Regulation handouts.

**How good each source is.**
- Calendars. Spanish and Ukrainian are careful human work. Russian is human but careless: made-up weekday
  headers (CAL-RU p1 "ПО В С Ч ПЯ"), English word order ("Август 19"), "осенний каникул", and "for K-B" left in
  English (CAL-RU p2). Use it for words, not for grammar or format.
- 2016-17 handbooks. Good human translations. Russian writes ё ("ребёнку", HB-RU p5).
- 2023-24 newsletters. Machine translated. Tells: "Si usted esinterésed, aplicar aquí" (NL-2024-02-ES p5),
  "Если тыинтересЭд, применять здесь" (NL-2024-02-RU p5), "Якщо виінтересвид, застосувати тут"
  (NL-2024-02-UK p5), "Зараз найму!" (same page). They flip between formal and informal "you" from one line
  to the next. Use them only to see which everyday word appears, never for tone.
- Amplify. Professional Spanish for families and students.

**Programs.** Dual language is Spanish/English at Field and Whitman and Russian/English at Kilmer and Poe,
K-5, about 80% home language in K-2 (https://ccsd21.org/equity-learning/dual-language/). So Russian, like
Spanish, is a language children learn to read in at school. There is no Ukrainian program. Spanish
bilingual (Pre-K to 3) runs at Frost, Hawthorne, Kilmer, and Twain
(https://ccsd21.org/equity-learning/bilingual-and-english-as-a-second-language/).

## District tone

**Spanish.** Families get formal *usted*: "Estimados estudiantes y padres" and "pregunte al maestro de su
hijo/a" (HB-ES p4), "Estimado Padre de familia o tutor" (HB-ES p51), "padres/tutores" (HB-ES p10). The
district never writes to students alone; they're addressed with their parents as *ustedes* (HB-ES p4).
Amplify's student pages use *tú* ("Muestra tus ideas", "asigna", "resuelve", ADM3-ES p3-4); its caregiver
lines use *usted* ("Puede leer… con su estudiante", ADM3-ES p1). Words lean Mexican and US: "salón de
clases" and "maestro del salón" (HB-ES p4), "computadora" (HB-ES p28), "Kinder" and "Preescolar"
(CAL-ES p2). One slip: "teléfonos móviles" (HB-ES p30), where Mexico says "celular". The Spanish calendar
copies English Title Case ("Primer Día de Clases", "Todos los Edificios están Cerrados"); Spanish uses
sentence case. Weekdays and months are lowercase, as Spanish writes them.

**Russian.** Families get formal *вы*, lowercase in the body: "Уважаемый родитель/опекун!" (FEE-RU p1),
"Уважаемые учащиеся и родители!" (HB-RU p5), "спросите учителя вашей дочери или сына" (HB-RU p5). Students
are "учащиеся" in formal text. The handbook writes ё; the fee letter doesn't ("ребенок", FEE-RU p1).

**Ukrainian.** The only careful source is the calendar. It writes dates in the genitive ("19 серпня"),
weekdays lowercase ("понеділок"), 24-hour times ("9:00 – 15:30"), "до обіду" and "після обіду" for AM
and PM, and the apostrophe ’ ("п’ятниця", "пам’яті") (CAL-UK p1-2). No Ukrainian text addresses anyone
directly except the machine newsletters.

**Kept in English, in every language.** School and district names ("School District 21" inside Russian
sentences, HB-RU p5; "Cindy Kile (Синди Кайл)", FEE-RU p2). "Pre-K", "K-A", "K-B" (all calendars).
"AM" and "PM" in the Russian calendar (CAL-RU p2). Hours in the Spanish calendar ("9 a.m. to 3:30 p.m.",
CAL-ES p1). Product and program names: Chromebook (NL-2023-11-UK p6), ParentSquare, PowerSchool, SNAP, TANF
(FEE-RU p1), Caregiver Hub (ADM3-ES p1). Amplify also prints the English task word beside the Spanish on
student pages ("Muestra tus ideas. Show your thinking", "Dibuja Draw", ADM3-ES p4).

## Choices for the board

**"You" to a student.** Text inside a window speaks to children. Use the singular informal: *tú* (es), *ты* (ru),
*ти* (uk). That matches Amplify's student pages and how Russian and Ukrainian children's material talks to a child.
Never *vosotros*. When a line clearly speaks to the whole class, use the plural: *ustedes* ("¡Fórmense!"), *вы*
("Постройтесь"), *ви* ("Шикуйтеся"). Example lines: "Toma agua", "Попей воды", "Попий води".

**"You" to the teacher.** Menus, title bars, and the board's own words speak to the teacher, unless a note says the
class reads them. Spanish takes *tú*. Russian and Ukrainian take *вы* and *ви*, lowercase, or leave "you" out. They
show English for now.

**Buttons.** Spanish takes the infinitive (Iniciar, Pausar, Reanudar, Restablecer), as Apple's es-MX
Clock does. Russian and Ukrainian take a short noun or infinitive (Старт, Стоп, Пауза; Продолжить /
Продовжити; Сбросить / Скинути).

**Gender.** The board never knows a child's gender. In Spanish, a word a student picks for themselves takes no
gender, such as Con sueño, Enojo, and Ganas de aprender. Other single words may use the masculine, as Mexican
classroom posters do, or a gender-free word (triste, feliz). Russian and Ukrainian use nouns or
present-tense verbs, which carry no gender: "Грусть", "Болею", "Побеждает {name}". Avoid past tense with a
name in Russian and Ukrainian ("выиграл/выиграла").

**Plurals.** Spanish has one and other. Russian and Ukrainian need four slots for Intl.PluralRules: one (1,
21, 31), few (2-4, 22-24), many (0, 5-20, 25-30), and other (fractions such as 1.5). The noun's case also
changes after "for N" (accusative: "1 минуту", "1 хвилину").

**Numbers, dates, and time.** Math stays English: "." for decimals, "1,000" grouping, ÷ and ×.
Mexico already uses the point, so Spanish has no conflict. Russian and Ukrainian schools write "3,5", ":"
for divide, and "·" for times; the board does not follow them. Dates: spell the month to avoid 11/12 vs
12/11 ("19 de agosto", "19 августа", "19 серпня"). The week starts on Sunday, as in an American classroom.
Time is 12-hour in every language. Russian and Ukrainian give the time of day in words: "3:05 дня", "9:05 ранку".

**Spanish: Mexico, not Spain.** computadora (not ordenador), celular (móvil), chamarra (chaqueta), playera
(camiseta), enojado (enfadado), tomar agua (beber), jugo (zumo), carro, pizarrón (pizarra), alberca
(piscina), plastilina, crayolas, "Alto" on stop signs (not "Stop" or "Pare"), "amarillo" light (not
"ámbar"), "el clima" for weather (not "el tiempo"), "maestro" (not "profesor") for K-8. Never "excitado"
for excited: use "emocionado". Search words pair northern and central Mexican words, such as carro and coche, or
almuerzo and lonche.

**Ukrainian that never reads as Russian.** Write Ukrainian words, not Russian ones in Ukrainian letters.
зараз (сейчас), тиждень (неделя; uk "неділя" is Sunday), годинник (часы; uk "година" is an hour, "час" is
time), хвилина (минута), секундомір (секундомер), наступний (следующий), найкращий (лучший), відповідь
(ответ), дорівнює (равно), остача (остаток), відсоток (процент), Скинути (Сбросить), Скасувати
(Отменить), Час сплив (Время вышло), червоний (красный), жовтий (желтый), хмарно (облачно), мряка
(морось), вітер (ветер), сніг (снег), схід / захід сонця (восход / закат), рукавички (перчатки), чоботи
(сапоги), мова (язык). Month names share nothing with Russian. Letters ы, э, ъ, and ё never appear;
і, ї, є, ґ, and the apostrophe ’ do. Ukrainian also has a vocative for names ("Аню"), so don't address a
child by a typed name.

**Russian ё.** Always write it (жёлтый, зелёный, всё, ещё), as HB-RU does. Young readers learn with ё.

**Words that carry a sexual sense in children's text.** es "excitado", ru "возбуждение / возбуждённый",
uk "збудження / збуджений". Use "emocionado", "восторг", "захват" instead.

## Legend

<!-- glossary:legend -->
| Code | Document | URL |
| --- | --- | --- |
| CAL-EN | CCSD21 2026-27 academic calendar, English (2 pages) | https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-ENG.pdf |
| CAL-ES | CCSD21 2026-27 academic calendar, Spanish (2 pages, human translation) | https://ccsd21.org/wp-content/uploads/2026/04/2026-2027-Academic-Calendar-SPA-1.pdf |
| CAL-RU | CCSD21 2026-27 academic calendar, Russian (2 pages, human but careless) | https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-RUS.pdf |
| CAL-UK | CCSD21 2026-27 academic calendar, Ukrainian (2 pages, good human translation) | https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-UKR.pdf |
| HB-ES | CCSD21 Parent-Student Handbook 2016-17, Spanish (53 pages, human translation) | https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookSpanish.pdf |
| HB-RU | CCSD21 Parent-Student Handbook 2016-17, Russian (51 pages, human translation) | https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookRussian.pdf |
| HB-EN | CCSD21 Parent-Student Handbook 2016-17, English | https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookEnglish.pdf |
| FEE-RU | CCSD21 FY27 fee waiver letter and application, Russian (3 pages) | https://ccsd21.org/wp-content/uploads/2026/07/FY27-CEP-Fee-Waiver-Letter-and-Application-RUSSIAN.pdf |
| ADM3-ES | Amplify Desmos Math, grade 3 unit 4 caregiver overview, Spanish (29 pages) | https://amplify.com/wp-content/uploads/2025/09/ADM-3-4-caregiver-unit-overview-1E-ES.pdf |
| ADM4-ES | Amplify Desmos Math, grade 4 unit 4 caregiver overview, Spanish (29 pages) | https://amplify.com/wp-content/uploads/2025/09/ADM-4-4-caregiver-unit-overview-1E-ES.pdf |
| AIRNOW-ES | EPA AirNow, AQI basics in Spanish (US government) | https://www.airnow.gov/aqi/aqi-basics-in-spanish/ |
| COBB-ES | Cobb County (GA) schools, Zones of Regulation parent resource, English-Spanish (not CCSD21) | https://media.cobbk12.org/media/WWWCobb/medialib/zonesofregulation_parentresource_english-spanish_spanishrevised.1a4a16134473.pdf |
| BMC-ES | Boston Medical Center, Zonas de regulación emocional, 2015 (not CCSD21) | https://www2.bmc.org/sites/default/files/Patient_Care/Specialty_Care/Pediatrics%20-%20Autism/resources/Zonas%20de%20regulaci%C3%B3n%20emocional.pdf |
| NL-YYYY-MM-LL | CCSD21 Family Newsletter, 2023-24, Google Drive PDFs (machine translated; weak evidence) | One Drive file per month and language; full URL in tools/glossary.json |
<!-- /glossary:legend -->

## Words

<!-- glossary:words -->
### School and people

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| school | escuela | школа | школа | CAL-ES p1, CAL-RU p1, CAL-UK p1 | Calendars: "Escuela Primaria", "Начальная школа", "Початкова школа". |
| class (the group of students) | clase; grupo | класс | клас | CAL-ES p2, CAL-RU p2, CAL-UK p2 | Mexican teachers call their class "el grupo". A lesson is "clase" (es), "урок" or "занятие" (ru), "урок" or "заняття" (uk). ru/uk "класс/клас" also means grade. |
| classroom | salón de clases | класс | клас; класна кімната | HB-ES p4, HB-RU p5 | District: "en el salón de clases", "с учащимися в классе". "Aula" is Spain-leaning and formal; it shows up only in the machine-translated newsletter (NL-2023-11-ES p2). |
| teacher | maestro; maestra | учитель; учительница | учитель; учителька | HB-ES p4, HB-RU p5, CAL-UK p1 | Mexico says "maestro/maestra" in K-8, not "profesor". Ukrainian swaps у/в by sound: "Учитель" at the start, "до вчителя" after a vowel (CAL-UK p1 "вчительські"). |
| student | estudiante; alumno | ученик; ученица | учень; учениця | HB-ES p4, HB-RU p4, NL-2023-10-UK p2 | District writes "estudiantes" (es) and formal "учащиеся" (ru). For K-8 kids use ru "ученик", uk "учень" (NL "учнів"). uk "студент" means a college student; the machine newsletters misuse it. |
| homeroom teacher | maestro del salón | классный руководитель | класний керівник | HB-ES p4, HB-RU p5 | Both from the handbook sign-off form. |
| friend | amigo; amiga | друг; подруга | друг; подруга | ADM3-ES p3 | Zones idea "Help a friend": "Ayuda a un amigo", "Помоги другу", "Допоможи другові". |
| group | grupo | группа | група | CAL-ES p2, CAL-RU p2, NL-2023-12-UK p7 | Plurals: ru 1 группа, 2 группы, 5 групп; uk 1 група, 2 групи, 5 груп. "Make 3 groups": "Hacer 3 grupos", "Сделать 3 группы", "Створити 3 групи". |
| team | equipo | команда | команда | HB-ES p38, HB-RU p12, NL-2023-10-UK p2 | "Deportes de equipo", "командных видах спорта". |
| turn | turno | ход; очередь | хід; черга | — | "Your turn": "Es tu turno", "Твой ход", "Твій хід". "Take turns": "Turnarse", "По очереди", "По черзі". |
| absent (out today) | ausente | отсутствует; отсутствующие | немає; відсутні | — | In Picker's Absent…, a word under one student's name must fit anyone: es "Ausente", ru the verb "Отсутствует", uk "Немає", as at roll call ("відсутній" and "відсутня" have a gender). Plurals have none: "Ausentes…", "Отсутствующие…", "Відсутні…". "2 absent": "2 ausentes", "Отсутствуют: 2", "Відсутніх: 2". "Tap who's absent", to the teacher: "Toca a los ausentes", "Отметьте отсутствующих", "Позначте відсутніх". |
| winner | ganador; ganadora | победитель; победительница | переможець; переможниця | — | Gendered in all three, and the board does not know a name's gender. Prefer a verb: "{name} wins" as "¡Gana {name}!", "Побеждает {name}!", "Перемагає {name}!". Ukrainian puts names in the vocative when you speak to someone ("Аню"); a name the teacher typed cannot be inflected, so avoid direct address with a name. |
| name / names | nombre; nombres | имя; имени; имён | ім’я; імені; імен | — | ru 1 имя, 2 имени, 5 имён; uk 1 ім’я, 2 імені, 5 імен. "8 names": "8 nombres", "8 имён", "8 імен". |
| grade (school level) | grado | класс | клас | CAL-ES p2, ADM3-ES p1, CAL-RU p2, CAL-UK p2 | Ordinals: es "3.er grado", "2.º grado" (Amplify style); ru "3-й класс"; uk "3-й клас". District: "Grados 1-8", "1-8 классы", "1–8 класи". |
| kindergarten | kínder | подготовительный класс | підготовчий клас | CAL-ES p2, CAL-RU p2, CAL-UK p2 | District es writes "Kinder" (RAE: "kínder"). CAL-RU keeps the English word "Kindergarten". CAL-UK says "дитячий садок", which means daycare. On the board, "K" works in all four. |
| preschool / Pre-K | preescolar | дошкольная программа (Pre-K) | дошкільна програма (Pre-K) | CAL-ES p2, CAL-RU p2, CAL-UK p2 | ru/uk calendars keep "Pre-K" in Latin letters (CAL-RU also writes "Пре-K"). Keep дошкольная and дошкільна for Pre-K only, so it never reads as kindergarten. The localization guide gives these words. |
| parents / guardians | padres; tutores | родители; опекуны | батьки; опікуни | HB-ES p10, HB-RU p10, NL-2023-11-UK p3 | District: "padres/tutores", "родителям или опекунам", "батьків/опікунів". uk "батьки" is plural only. |

### Time and schedule

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| schedule | horario | расписание | розклад | CAL-ES p1, CAL-UK p1 | Calendars: "HORARIO ESCOLAR", "РОЗКЛАД НАВЧАЛЬНОГО ДНЯ". CAL-RU p1 says "УЧЕБНЫЕ ЧАСЫ" (school hours). |
| day / days | día; días | день; дня; дней | день; дні; днів | CAL-ES p1, CAL-RU p1, CAL-UK p1 | ru 1 день, 2 дня, 5 дней; uk 1 день, 2 дні, 5 днів. |
| week | semana | неделя | тиждень | HB-ES p4, HB-RU p5, NL-2023-10-UK p2 | False friend: uk "неділя" means Sunday. Never write "неделя" in Ukrainian. |
| today | hoy | сегодня | сьогодні | NL-2023-10-ES p4, NL-2023-10-RU p4, NL-2023-10-UK p4 |  |
| tomorrow | mañana | завтра | завтра | — | es "mañana" also means "morning". |
| yesterday | ayer | вчера | учора | — | uk "учора" and "вчора" are both standard; use "Учора" at the start of a label. |
| now | ahora | сейчас | зараз | — | Clock "Now" button and Weather "Now" column. uk "зараз", never "сейчас". |
| morning | mañana; por la mañana | утро; утром | ранок; вранці | CAL-ES p2, CAL-UK p2 | Greeting: "Buenos días", "Доброе утро", "Доброго ранку". CAL-ES p2 "Clases solo por la Mañana". CAL-UK p2 writes "до обіду" (before lunch) for AM. |
| afternoon | tarde; por la tarde | день; после обеда | день; після обіду | CAL-UK p2 | Greeting: "Buenas tardes", "Добрый день", "Добрий день". CAL-UK p2 "(після обіду)" for PM. CAL-RU p2 leaves "AM" and "PM" in English. |
| a.m. / p.m. | a.m.; p.m. | ночи; утра; дня; вечера | ночі; ранку; дня; вечора | CAL-ES p1, NL-2023-10-ES p6, CAL-RU p2 | Spanish as Intl es-US and es-MX write it ("2:50 p.m.") and as CAL-ES p1 prints it ("9 a.m. to 3:30 p.m."). With no space it never breaks across a line on the Clock's Teaching face. RAE and NL-2023-10-ES p6 space it, a. m. The Clock's Time in words says it in full: de la madrugada 0:00-3:59, de la mañana, de la tarde, and de la noche, as Russian and Ukrainian split the day. Russian and Ukrainian say the part of the day after a 12-hour time: ночи and ночі 0:00-3:59, утра and ранку 4:00-11:59, дня 12:00-17:59, вечера and вечора 18:00-23:59 ("2:50 дня", "9:05 ранку"). Only the Clock's LCD and LED lights keep AM and PM, in Latin letters, as CAL-RU p2 prints them. |
| hour / hours | hora; horas | час; часа; часов | година; години; годин | HB-ES p15, HB-RU p9, NL-2023-11-UK p6 | ru/uk need four plural forms: one (1, 21), few (2-4), many (5-20, 0), other (1.5): ru час/часа/часов/часа, uk година/години/годин/години. Short: "h", "ч", "год". uk "час" means time and "годинник" means clock. |
| minute / minutes | minuto; minutos | минута; минуты; минут | хвилина; хвилини; хвилин | NL-2024-02-ES p4, NL-2024-02-RU p4, NL-2024-02-UK p4 | After "for" ru/uk take the accusative: "1 минуту", "1 хвилину" ("Sit quietly for 2 minutes": "Siéntate en silencio 2 minutos", "Посиди тихо 2 минуты", "Посидь тихо 2 хвилини"). Other (1.5): "минуты", "хвилини". Short: "min", "мин", "хв" (uk is not "мин"). |
| second / seconds | segundo; segundos | секунда; секунды; секунд | секунда; секунди; секунд | — | Short: "s", "с", "с". Same four plural slots as minute. With hundredths, such as 3.45 or 1.00: segundos, секунды, секунди (the decimal form). |
| timer | temporizador | таймер | таймер | — | Apple es-MX Clock says "Temporizador". "Cronómetro" is the stopwatch. |
| stopwatch | cronómetro | секундомер | секундомір | — | uk "секундомір", not "секундомер". |
| clock | reloj | часы | годинник | — | ru "часы" is plural only. uk "годинник" (not "часи"). |
| time on a clock; how long | la hora; el tiempo | время | час | — | "Show the time": "Mostrar la hora", "Показать время", "Показати час". "Choose the time": "Elige la hora". How long is el tiempo: Stopwatch "Tiempo oculto". Russian and Ukrainian use one word for both. |
| hide (the time) | ocultar | скрыть | сховати | — | Clock's Read the clock "Hide the time": "Ocultar la hora", "Скрыть время", "Сховати час". Stopwatch "Time hidden": "Tiempo oculto", "Время скрыто", "Час сховано". One verb for hide in every widget. |
| noon; midnight | mediodía; medianoche | полдень; полночь | полудень; північ | — | The Clock's Words line, lowercase. uk північ also means north. |
| o'clock | en punto | час; часа; часов | година | — | "las diez en punto", "la una en punto". Hours take the article: la una, las dos. ru 1:00 is "час", as in "час ночи"; два, три, четыре часа; пять to одиннадцать часов. uk uses the feminine order word: "перша година", "десята година". |
| quarter past; half past; quarter to | y cuarto; y media; cuarto para | четверть; половина; без четверти | чверть на; пів на; за чверть | — | Mexico says "cuarto para las once", not Spain's "las once menos cuarto". After the hour, ru and uk name the hour under way: 10:15 "четверть одиннадцатого", "чверть на одинадцяту"; 10:30 "половина одиннадцатого", "пів на одинадцяту"; 12:30 "половина первого". Before it: 9:45 "без четверти десять"; 10:45 "за чверть одинадцята". |
| five twenty-seven | las cinco veintisiete | пять двадцать семь | п’ята двадцять сім | — | The time as a digital clock says it, in the Clock's Words line. The hour, the minutes, and the part of the day: "five twenty-seven p.m.", "las cinco veintisiete de la tarde", "пять двадцать семь дня", "п’ята двадцять сім дня". Minutes 1 to 9: "five oh five", "las cinco y cinco", "пять ноль пять", "п’ята нуль п’ять". ru and uk minutes take the feminine, for минута and хвилина: "час двадцать одна", "перша двадцять одна". With 24-hour time: "seventeen hundred", "las diecisiete en punto", "семнадцать часов", "сімнадцята година". |
| set the clock to (a time); yes! | pon el reloj a las; ¡Sí! | покажи на часах; Верно! | покажи на годиннику; Правильно! | — | The Clock's Set the clock, to students: tú, ты, and ти. es takes la for 1 o'clock: "Pon el reloj a la 1:30", "a las 4:30". The cheer, then the time: "¡Sí! El reloj marca las 4:30", "Верно! Часы показывают 4:30", "Правильно! Годинник показує 4:30". |
| clock hand | manecilla | стрелка | стрілка | — | "Arrastra una manecilla". ru and uk also mean an arrow, so next to arrow keys say "стрелку часов", "стрілку годинника". |
| arrow keys | teclas de flecha | клавиши со стрелками | клавіші зі стрілками | — | Clock "Drag a hand or use the arrow keys". |
| hours up; hours down; minutes up; minutes down | Adelantar la hora; Atrasar la hora; Adelantar los minutos; Atrasar los minutos | Час вперёд; Час назад; Минуты вперёд; Минуты назад | Година вперед; Година назад; Хвилини вперед; Хвилини назад | — | The Clock's set-time arrows. es Adelantar and Atrasar, as for setting a clock. ru singular Час, since "Часы" reads as the clock. |
| Set (badge while choosing a time) | Ajuste | Выбор | Вибір | — | The Clock's badge while the teacher picks a time. es is the word clocks and appliances print for set mode. 8 letters at most. |
| calendar | calendario | календарь | календар | CAL-ES p1, CAL-RU p1, CAL-UK p1 |  |
| start (button) | Iniciar | Старт | Старт | — | Plain "begin": "Empezar", "Начать", "Почати". Buttons: Spanish infinitive; ru/uk a noun or infinitive, as phone clock apps do. |
| stop (button) | Detener | Стоп | Стоп | — | A shouted "Stop!" in a game or on a sign is es "¡Alto!" (see stop/slow/go). |
| pause | Pausar | Пауза | Пауза | — | The title bar status "Paused" stays English (answers.md Q1). |
| resume | Reanudar | Продолжить | Продовжити | CAL-ES p2, CAL-RU p2, CAL-UK p2 | Button words above. The calendars' "classes resume" is "Regreso a Clases", "Уроки начинаются снова", "Відновлення занять". |
| reset | Restablecer | Сбросить | Скинути | — | es "Reiniciar" means restart; Apple es-MX stopwatch uses "Restablecer". uk "Скинути", not "Сбросить". |
| undo | Deshacer | Отменить | Скасувати | — | uk "Скасувати" is also "Cancel"; if both sit on one screen, make Cancel "Закрити" or rephrase. Avoid "Відмінити" (a Russism in this sense). Said after it happens: "Se deshizo el cambio", "Отменено", "Скасовано". The button stays "Deshacer". |
| cancel | Cancelar | Отмена | Скасувати | — |  |
| start over | Empezar de nuevo | Начать заново | Почати знову | — | Picker, Zones, Task Timer, and First/Then "Start over". |
| tap | tocar; Toca | нажать; Нажми; Нажмите | натиснути; Натисни; Натисніть | — | One student: "Toca", "Нажми", "Натисни". The teacher, or anyone at a mouse: "Toca", "Нажмите", "Натисніть". The whole class: "Toquen", "Нажмите", "Натисніть". Not Spain's "Pulsa". A title tooltip shows only with a mouse, so it takes the teacher form: "Toca para lanzar", "Нажмите, чтобы бросить", "Натисніть, щоб кинути". Notes too: "Toca para editar", "Нажмите, чтобы изменить", "Натисніть, щоб змінити". Phones say "Коснитесь" and "Торкніться"; children know "нажми" and "натисни" better. |
| press (a key) | Presiona | Нажми | Натисни | — | "Press = to work it out.": "Presiona = para resolver la operación.", "Нажми =, чтобы решить.", "Натисни =, щоб розв’язати." On-screen buttons still take "Toca" (see tap). |
| edit | editar | изменить | змінити | — | "Tap to edit": "Toca para editar", "Нажмите, чтобы изменить", "Натисніть, щоб змінити". ru "редактировать" and uk "редагувати" are longer and bookish. "Edit schedule": "Editar horario", "Изменить расписание", "Змінити розклад". "Edit list": "Editar lista", "Изменить список", "Змінити список". |
| type (text) | escribir; Escribe | написать; Напишите | написати; Напишіть | — | "Type a note…": "Escribe una nota…", "Напишите заметку…", "Напишіть нотатку…". All three say write, as apps do. Not es "teclear". ru "Введите" is bookish. |
| clear (empty it) | borrar; borrada | очистить; очищена | очистити; очищено | — | "Note cleared.": "Nota borrada.", "Заметка очищена.", "Нотатку очищено." Same verbs as the AC key: "Borrar todo", "Очистить всё", "Очистити все". |
| alarm (a timer's end sound) | alarma | сигнал | сигнал | — | "Stop alarm": "Detener alarma", "Выключить сигнал", "Вимкнути сигнал". "Stop the alarm to continue": "Detén la alarma para seguir", "Выключи сигнал, чтобы продолжить", "Вимкни сигнал, щоб продовжити". ru not "будильник", a wake-up clock. |
| time left | quedan; restante | осталось | залишилося | — | "Total left: 12:34": "Quedan en total: 12:34", "Всего осталось: 12:34", "Усього залишилося: 12:34". Before a box: "Tiempo restante:", "Осталось:", "Залишилося:". |
| running; paused (a timer's state) | en marcha; en pausa | идёт; на паузе | триває; на паузі | — | Inside a window. The title bar's Running and Paused stay English. Not the Pause button: "Pausar", "Пауза", "Пауза". |
| add (to a list) | agregar | добавить | додати | — | Not the math "sumar", "сложить" (see plus; add). "Add activity": "Agregar actividad", "Добавить занятие", "Додати заняття". Mexico "agregar", not "añadir". |
| delete | Eliminar | Удалить | Видалити | — | A ✕ that removes a row. |
| To Do (a list) | Pendientes | Список дел | Список справ | — | To Do's list, for screen readers. The widget's name stays English in the Widget Picker. |
| item (on a To Do list) | pendiente | дело | справа | — | "Add item": "Agregar pendiente", "Добавить дело", "Додати справу". "New item": "Nuevo pendiente", "Новое дело", "Нова справа". es, ru, and uk match the list's name, "Pendientes", "Список дел", and "Список справ". Not "tarea", which a Mexican class reads as homework. Not "задача", which sounds like work or a math problem. |
| check; checked (a box) | marcar; marcada | отметить; отмеченный | позначити; позначений | — | "Clear checked items?": "¿Borrar los pendientes marcados?", "Удалить отмеченные дела?", "Видалити позначені справи?". Same verbs as "Mark done" (see done; finished). |
| uncheck (a box) | desmarcar | снять отметку | зняти позначку | — | To Do's menu row Uncheck all stays English for now. When it moves: "Desmarcar todo", "Снять все отметки", "Зняти всі позначки". |
| close (a panel or picker) | Cerrar | Закрыть | Закрити | — | The ✕ of the Symbol Picker (b21.emoji.close). Each widget has its own row until the SDK has a common word for it. |
| search | Buscar | Поиск | Пошук | — | "Search symbols": "Buscar símbolos", "Поиск символов", "Пошук символів". "Search cards": "Buscar tarjetas", "Поиск карточек", "Пошук карток". "No matches": "Sin resultados", "Ничего не найдено", "Нічого не знайдено". "Search for a town": "Buscar una ciudad", "Поиск города", "Пошук міста". |
| recent (a picker's first tab) | Recientes | Недавние | Нещодавні | — | First/Then Board's card picker and the Symbol Picker: the ones used last, newest first. A plural that fits cards or emoji. |
| Symbol Picker | Galería de símbolos | Галерея символов | Галерея символів | — | Where a teacher picks an emoji or a picture of their own. Called the emoji picker until 2026.12.25-5. Named like the Widget Picker: "Galería de widgets", "Галерея виджетов", "Галерея віджетів". A symbol is an emoji or a picture: "símbolo", "символ", "символ". |
| mine (the Symbol Picker's tab) | Mías | Мои | Мої | — | The teacher's own images. A plural that fits imágenes, картинки, and картинки. "Add image…": "Agregar imagen…", "Добавить картинку…", "Додати картинку…". |
| signs (the Symbol Picker's last tab) | Signos | Знаки | Знаки | — | Hearts, arrows, plus, question marks, and flags. Called Symbols until 2026.12.25-6. "Search symbols" searches every tab, so no one tab is Symbols. |
| emoji | emoji | эмодзи | емодзі | — | Spanish plural "emojis", as in "3 emojis". Russian and Ukrainian stay the same. uk "емодзі", not "емоджі". The Faces tab is "Caritas", "Смайлики", "Смайлики". |
| next | Siguiente | Далее; следующий | Далі; наступний | HB-ES p15, HB-RU p15, NL-2023-10-UK p5 | Button: "Siguiente", "Далее", "Далі". Adjective: "el próximo año", "следующий учебный год", "наступного тижня". uk never "следующий". "Next: Art": "Siguiente: Art", "Далее: Art", "Далі: Art". |
| previous | Anterior | Назад; предыдущий | Назад; попередній | — | "Previous month": "Mes anterior", "Предыдущий месяц", "Попередній місяць". |
| back (button) | Atrás | Назад | Назад | — | The Calculator's ‹ step button and Weather's Back. There is no common word for it, so each widget has its own row. |
| show all | Mostrar todo | Показать всё | Показати все | — | The Calculator's step button. uk все after a vowel. |
| month | mes | месяц | місяць | — | "Previous month" and "Next month": "Mes anterior", "Mes siguiente"; "Предыдущий месяц", "Следующий месяц"; "Попередній місяць", "Наступний місяць". |
| done; finished | ¡Listo!; terminado | Готово! | Готово! | — | The button is "Listo", "Готово", "Готово", with no ¡! or !: the common word b21.done. "Mark done": "Marcar como listo", "Отметить, что готово", "Позначити як готове". "All done!": "¡Todo listo!", "Всё готово!", "Усе готово!". |
| ready | listo; lista | готов; готова | готовий; готова | BMC-ES p1 | Gendered. Zones' Ready to learn takes no gender in any language: "Ganas de aprender", "Готовность учиться", "Готовність учитися". BMC-ES p1 says "Listo para aprender". |
| time's up | ¡Se acabó el tiempo! | Время вышло! | Час сплив! | — | uk "Час сплив" is the native idiom; "Час вийшов" copies Russian. |
| almost done (time nearly up) | Queda poco tiempo | Осталось немного | Залишилося трохи | — | Timer warning: the time, not a task, is nearly up. Title bar stays English (Q1). |
| lap | vuelta | круг | коло | — | "Lap 3": "Vuelta 3", "Круг 3", "Коло 3". "Fastest lap": "Vuelta rápida", "Лучший круг", "Найшвидше коло", the racing terms. Short tags: "Rápida", "Лучший", "Найшвидше". "Vuelta más rápida" (17) and "Самый быстрый круг" (18) are longer than the Lap list's tag allows (14), and the window would grow. |
| run (one try at the record) | intento | попытка | спроба | — | Stopwatch "Next run", "This run", "New run": "Próximo intento", "Este intento", "Nuevo intento"; "Следующая попытка", "Эта попытка станет рекордом", "Новая попытка"; "Наступна спроба", "Ця спроба", "Нова спроба". A try at the class's record, for any routine. Not a lap (vuelta, круг, коло) or a race (carrera, забег). |
| faster; slower; longer (than the record) | más rápido; más lento; más | быстрее; медленнее; дольше | швидше; повільніше; довше | — | "1.25 segundos más rápido". By how much, ru and uk take на and the accusative: на 1 секунду, на 2 секунды, на 5 секунд; на 1 секунду, на 2 секунди, на 5 секунд. With hundredths: на 1.25 секунды, на 1.25 секунди. |
| fell short (of the record) | menos | не хватило | не вистачило | — | "22 seconds short": "22 segundos menos", "не хватило 22 секунд", "не вистачило 22 секунд". ru and uk take the genitive: не хватило 1 секунды, 2 секунд, 21 секунды; не вистачило 1 секунди, 2 секунд, 22 секунд. |
| a fraction of a second (under 1 second) | menos de 1 segundo | доля секунды | частка секунди | — | "Under 1 second faster": "menos de 1 segundo más rápido", "на долю секунды быстрее", "на частку секунди швидше". Short: "faltó menos de 1 segundo", "не хватило доли секунды", "не вистачило частки секунди". Never uk доля, which means fate. |
| let go (of a button) | suelta | отпусти; отпустишь | відпусти; відпустиш | — | "Let go to stop": "Suelta para detener", "Отпустишь — и стоп", "Стоп, коли відпустиш". Speaks to the one holding it (tú, ты, ти). |
| record; best time | récord; mejor tiempo | рекорд; лучшее время | рекорд; найкращий час | — | "New record": "¡Nuevo récord!", "Новый рекорд!", "Новий рекорд!". uk "найкращий", not "лучший". |
| total (time) | total | всего | усього | ADM3-ES p3 | Stopwatch "Total" beside a lap time. Dice total is "Suma"/"Сумма"/"Сума" (see Games). |
| holiday (no school) | día festivo (no hay clases) | праздник (занятий нет) | свято (занять немає) | CAL-ES p1, CAL-RU p1, CAL-UK p1 | Calendar legends: "Día Festivo (No hay Clases)", "праздничный день (Школы нет)", "Свято (занять немає)". The board says ru "Занятий нет", as the localization guide asks, not the legend's "Школы нет". Write Spanish in sentence case, not the calendar's Title Case. |
| first day of school | primer día de clases | первый день занятий | перший день навчання | CAL-ES p1, CAL-RU p1, CAL-UK p1 |  |
| break (days off) | vacaciones | каникулы | канікули | CAL-ES p2, CAL-RU p2, CAL-UK p1 | "Winter break": "Vacaciones de invierno", "Зимние каникулы", "Зимові канікули". ru/uk are plural only (CAL-RU p1 "осенний каникул" is a grammar error). |
| school year | año escolar | учебный год | навчальний рік | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |

### Weekdays

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| Sunday | domingo (dom) | воскресенье (Вс) | неділя (Нд) | — | Not on the district calendar (school days only). US and Mexican calendars start on Sunday; Russian and Ukrainian ones start on Monday. |
| Monday | lunes (lun) | понедельник (Пн) | понеділок (Пн) | CAL-ES p2, CAL-RU p2, CAL-UK p2 | Weekdays are lowercase mid-sentence in all three. The ru/uk calendars use made-up headers ("ПО В С Ч ПЯ", "ПО В С Ч П'"); use the standard two-letter forms shown. |
| Tuesday | martes (mar) | вторник (Вт) | вівторок (Вт) | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |
| Wednesday | miércoles (mié) | среда (Ср) | середа (Ср) | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |
| Thursday | jueves (jue) | четверг (Чт) | четвер (Чт) | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |
| Friday | viernes (vie) | пятница (Пт) | п’ятниця (Пт) | CAL-ES p2, CAL-RU p2, CAL-UK p2 | uk apostrophe is ’ (U+2019), as CAL-UK p2 "п’ятниця". |
| Saturday | sábado (sáb) | суббота (Сб) | субота (Сб) | — | uk "субота" has one б. |
| on (a weekday); through (a weekday) | el domingo; hasta el domingo | в воскресенье, во вторник; до воскресенья | у неділю; до неділі | — | Weather's onDay.* (ru accusative, во before вторник) and throughDay.* (genitive). uk onDay rows write у (у неділю, у вівторок, у п’ятницю), which suits a sentence's start and a consonant before it. After a vowel, в reads better (Повня в неділю), but one row can't know what comes before. |

### Months

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| January | enero | январь | січень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de enero", "19 января", "19 січня". Month names are lowercase in all three except at the start of a header. Ukrainian names share nothing with Russian. CAL-RU p2 writes "Август 19" (English order); don't copy it. Intl gives ru "январь 2027 г." and uk "січень 2027 р."; capitalize the first letter for a header. Calendar titles leave out "г.", "р.", and Spanish "de", like the district calendars: "Septiembre 2026", "Сентябрь 2026", "Вересень 2026". |
| February | febrero | февраль | лютий | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de febrero", "19 февраля", "19 лютого". |
| March | marzo | март | березень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de marzo", "19 марта", "19 березня". |
| April | abril | апрель | квітень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de abril", "19 апреля", "19 квітня". |
| May | mayo | май | травень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de mayo", "19 мая", "19 травня". |
| June | junio | июнь | червень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de junio", "19 июня", "19 червня". |
| July | julio | июль | липень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de julio", "19 июля", "19 липня". |
| August | agosto | август | серпень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de agosto", "19 августа", "19 серпня". |
| September | septiembre | сентябрь | вересень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de septiembre", "19 сентября", "19 вересня". |
| October | octubre | октябрь | жовтень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de octubre", "19 октября", "19 жовтня". |
| November | noviembre | ноябрь | листопад | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de noviembre", "19 ноября", "19 листопада". |
| December | diciembre | декабрь | грудень | CAL-ES p1, CAL-RU p1, CAL-UK p1 | In a date: "19 de diciembre", "19 декабря", "19 грудня". |

### Seasons

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| fall; autumn | otoño | осень | осінь | CAL-ES p1, CAL-RU p1, CAL-UK p1 | Calendars: "Vacaciones otoño", "осенний", "Осінні канікули". |
| winter | invierno | зима | зима | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |
| spring | primavera | весна | весна | CAL-ES p2, CAL-RU p2, CAL-UK p2 |  |
| summer | verano | лето | літо | — |  |

### Class activities and subjects

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| activity | actividad | занятие | заняття | HB-ES p6, CAL-RU p1, CAL-UK p1 | ru "мероприятие" means an event; a class activity is "занятие". |
| first / then | Primero / Después | Сначала / Потом | Спочатку / Потім | — | Standard first-then board words in each language. The widget's CSS makes them capitals. |
| break (short rest) | descanso | перерыв | перерва | — | Keep apart from recess in uk (see next row). |
| recess | recreo | перемена | велика перерва | HB-ES p40, NL-2024-02-RU p5, NL-2024-02-UK p5 | HB-ES p40 "Educación Física/Recreo". HB-RU p39 drops recess. The machine newsletters say "перемен", "перерв". Russian and Ukrainian schools have no recess; "перемена" is the break between lessons. uk "велика перерва" (the long break) keeps it apart from "перерва". |
| lunch | almuerzo | обед | обід | HB-ES p6, HB-RU p7, NL-2024-02-UK p5 | "Programa de desayuno y almuerzo", "Программа завтрака и обеда". Mexican kids also say "lonche". |
| snack | refrigerio | перекус | перекус | — | Mexican school word "refrigerio". "Merienda" is an afternoon snack; "bocadillo" is a sandwich in Spain. |
| reading | lectura | чтение | читання | HB-ES p3, HB-RU p4, NL-2023-12-UK p4 |  |
| writing | escritura | письмо | письмо | ADM4-ES p14 | ru "письмо" also means a letter. uk "письмо" is writing, the script or the school subject. A letter is "лист". |
| note (written) | nota | заметка | нотатка | — | The Notes widget, as in the phone apps "Notas", "Заметки", "Нотатки". ru and uk "записка" is a note left for someone. |
| math | matemáticas | математика | математика | HB-ES p3, HB-RU p4, NL-2024-02-UK p4 |  |
| science | ciencias | естествознание | природознавство | NL-2024-04-ES p4, NL-2024-04-RU p4 | NL: "Evaluación de ciencias", "естественных наук". ru "наука" alone is wrong for the school subject. For middle school "естественные науки", "природничі науки". |
| art | arte | рисование | малювання | — | K-5 art class is drawing class in ru/uk. Middle school: "ИЗО", "образотворче мистецтво". |
| music | música | музыка | музика | NL-2023-12-RU p2 | "Music class": "Clase de música", "Урок музыки", "Урок музики". |
| PE; gym | educación física; gimnasio | физкультура; спортзал | фізкультура; спортзал | HB-ES p40, HB-RU p39, NL-2023-10-UK p6, NL-2023-11-ES p4, NL-2023-11-UK p4 | Class: "educación física", "физкультура" (HB-RU p39), "фізкультура". Room: "gimnasio", "спортзал". |
| library | biblioteca | библиотека | бібліотека | NL-2023-10-ES p6, NL-2023-10-RU p6, NL-2023-10-UK p6 |  |
| social studies | estudios sociales | обществознание | суспільствознавство | — | The school subject. ru "окружающий мир" is the elementary subject in Russia; a reviewer may prefer it for K-5. |
| read aloud | lectura en voz alta | чтение вслух | читання вголос | — | The teacher reads a book to the class. |
| small group | grupo pequeño | работа в малой группе | робота в малій групі | — | A few students work with the teacher. As a picture card, ru and uk name the work. |
| partner work | trabajo en parejas | работа в парах | робота в парах | — |  |
| center (learning station) | centro | станция | станція | — | A station students move through in turn. ru and uk "станция", "станція", as in station rotation. |
| morning meeting | reunión de la mañana | утренний круг | ранкова зустріч | — | uk "Ранкова зустріч" is the New Ukrainian School’s own name for it. |
| nurse; nurse’s office | enfermería | медпункт | медпункт | — | A picture card names the place: "Enfermería", "Медпункт". The person: "enfermera", "медсестра", "медсестра". |
| clean up | Recoger | Уборка | Прибирання | — | Mexican teachers: "¡A recoger!". "Limpiar" means to wipe clean. |
| line up | Hacer fila | Построиться | Шикуватися | — | Mexican classrooms say "Formarse" ("¡Fórmense!"); "hacer fila" is understood everywhere. |
| quiet | silencio | тишина | тиша | — | "Quiet corner": "Rincón tranquilo", "Тихий уголок", "Тихий куточок". "Calm corner": "Rincón de la calma", "Уголок спокойствия", "Куточок спокою". Sending a student there: "Ve al rincón de la calma", "Сходи в уголок спокойствия", "Сходи в куточок спокою". Not ru "Иди в уголок…", which echoes the punishment "Иди в угол!". |
| listen | escuchar | слушать | слухати | — | uk "слухати", not "слушати". |
| wash hands | Lavarse las manos | Помыть руки | Помити руки | — |  |
| bathroom | baño | туалет | туалет | — | Mexico "baño"; "sanitario" is formal signage. |
| computer | computadora | компьютер | комп’ютер | HB-ES p28, HB-RU p28, NL-2023-11-UK p6 | Mexico/US "computadora" (Spain "ordenador"). Keep "Chromebook" and "iPad" in Latin letters, as the district does (NL-2023-11-UK p6). |
| cell phone | celular | мобильный телефон | мобільний телефон | HB-ES p30, HB-RU p30, COBB-ES p2 | HB-ES p30 used Spain's "teléfonos móviles"; Mexican/US Spanish says "celular" (COBB-ES p2). |
| language | idioma | язык | мова | — | uk "мова", never "язик" (that is the tongue). Menu names stay English (Tyler). |

### Picture cards

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| card (picture card) | tarjeta | карточка | картка | — | First/Then Board's picture cards. Not es "carta", nor ru "карта", a map or a playing card. |
| theme (colors) | tema | тема | тема | — | A widget's set of colors. es masculine: "Clásico". |
| mark done (a card or a task) | marcar como listo | отметить, что готово | позначити як готове | — | First/Then Board marks a card with a tap and shows no words for it. ru not "как готовое", which reads as ready-made. |
| swap (trade places) | intercambiar | поменять местами | поміняти місцями | — | ru and uk need "местами", "місцями": without it, "поменять X и Y" reads as replace them. |
| routine (card group) | Rutina | Режим | Режим дня | — | uk "Режим" alone reads as a mode or a setting. |
| reward | premio | награда | нагорода | — | First/Then Board's card group. |
| circle time | hora del círculo | общий круг | спільне коло | — | The class sits in a circle on the rug. US bilingual classrooms say "la hora del círculo". |
| speech therapy (schedule card) | terapia del habla | логопед | логопед | — | ru and uk schedule cards name the specialist, as their schools do. |
| playground | los juegos | площадка | майданчик | — | "Playground / swings": "Juegos / columpios", "Площадка / качели", "Майданчик / гойдалки". |
| headphones | audífonos | наушники | навушники | — | Mexico and the US. Spain says "auriculares". |
| blanket | cobija | одеяло | ковдра | — | Mexico (Spain "manta"). "Heavy blanket": "Cobija con peso", "Утяжелённое одеяло", "Обтяжена ковдра". |
| lunch box | lonchera | ланч-бокс | ланчбокс | — | Mexican "lonchera". |
| juice box | cajita de jugo | сок в коробочке | сік у коробочці | — |  |
| sticker | estampa | наклейка | наліпка | — | Mexico says "estampa". "Calcomanía" is a decal. |
| high five | Chocar los cinco | Дай пять | Дай п’ять | — | Fixed phrases. |
| building blocks | bloques para armar | конструктор | конструктор | — | Not "кубики", the Dice word. |

### Feelings (Zones of Regulation)

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| Zones of Regulation | Zonas de Regulación | Зоны регуляции | Зони регуляції | COBB-ES p2 | Zone names: "Zona azul/verde/amarilla/roja"; "Синяя/Зелёная/Жёлтая/Красная зона"; "Синя/Зелена/Жовта/Червона зона". Feelings below follow widgets/zones-check-in/words.js. |
| sad | Triste | Грусть | Сум | BMC-ES p1 | Pattern: words with no gender, since a student picks one for themselves and the board cannot know who. Spanish uses nouns and short phrases, not the masculine adjectives of Mexican classroom posters; ru/uk use nouns, as Russian and Ukrainian emotion cards do. Adjectives if wanted: ru грустный/грустная, uk сумний/сумна. |
| tired | Con sueño | Усталость | Втома | — | BMC-ES p1 says "Cansado". |
| sick | Me siento mal | Болею | Хворію | — | First-person verbs are gender-free. BMC-ES p1 says "Enfermo". |
| slow | Sin energía | Вялость | Млявість | — | The turtle chip. |
| ready to learn | Ganas de aprender | Готовность учиться | Готовність учитися | — | BMC-ES p1 says "Listo para aprender". |
| calm | En calma | Спокойствие | Спокій | — | BMC-ES p1 says "Tranquilo". |
| happy | Feliz | Радость | Радість | — | BMC-ES p1 also lists "Contento". |
| elevated | Mucha energía | Много энергии | Багато енергії | — | Avoid es "excitado", ru "возбуждение", uk "збудження": all carry a sexual sense. |
| silly | Ganas de jugar | Дурачусь | Пустую | — | Boston Medical Center's BMC-ES p1 says "Tonto", which means dumb. Elsewhere use "juguetón". Not ru "Балуюсь", which reads as misbehaving. Nouns if wanted: "Озорство", "Пустощі". |
| frustrated | Frustración | Досада | Досада | — | BMC-ES p1 says "Frustrado". ru/uk "фрустрация/фрустрація" is clinical. |
| angry | Enojo | Злость | Злість | — | BMC-ES p1 says "Enojado". Mexico "enojo" (Spain "enfado"). |
| intense | Tensión | Напряжение | Напруга | — | es "intenso" describes a personality, not a feeling. |
| overwhelmed | Es demasiado | Перегрузка | Перевантаження | — | A child's own words. BMC-ES p1 says "Abrumado" and "Agobiado". |
| worried | Preocupación | Тревога | Хвилювання | BMC-ES p1 | BMC-ES p1 says "Preocupado". Not uk "Тривога", the air-raid alert word, as the localization guide asks. |
| excited | Con mucha emoción | Восторг | Захват | — | Never es "excitado". "Emocionado" has a gender, and the localization guide offers this phrase. BMC-ES p1 has "Entusiasmado". |
| Drink water (an idea line) | Toma agua | Попей воды | Попий води | — | Sample of the "you" form for one student: tú (es), ты (ru), ти (uk). Mexico "tomar agua" (Spain "beber"). |
| Take 3 deep breaths | Respira hondo 3 veces | Сделай 3 глубоких вдоха | Зроби 3 глибокі вдихи | — | Numbers change the case: ru "3 глубоких вдоха", uk "3 глибокі вдихи". |
| Talk to your teacher | Habla con tu maestro | Поговори с учителем | Поговори з учителем | — | es uses the masculine as the generic. The board can't know the teacher is a woman ("tu maestra"). |
| stress ball; fidget | pelota antiestrés | мячик-антистресс | м’ячик-антистрес | COBB-ES p4 | "Use a fidget": "Usa un juguete antiestrés", "Возьми антистресс", "Візьми антистрес". |
| check in (Zones) | registrarse | отметиться | відмітитися | — | A student taps a card: "Toca tu zona para registrarte", "5 se registraron", "Toda la clase se registró". To the student who tapped, "Te registraste". ru and uk count with a colon, so the verb needs no gender: "Отметились: 5", "Відмітилися: 5". To the student, "Отмечено", "Відмічено". uk "відмітитися" in its "make a mark" sense. Not "позначитися", which means to affect. |
| class size | Tamaño de la clase | Учеников в классе | Учнів у класі | — | The number of students in the class. |
| counts (a tally) | Conteos | Подсчёт | Підрахунок | — | Zones Check-In's Counts view. "Counts cleared": "Conteos borrados", "Подсчёт сброшен", "Підрахунок скинуто". |
| breathe in / hold / breathe out | Inhala / Aguanta / Exhala | Вдох / Задержка / Выдох | Вдих / Затримка / Видих | — | Box breathing, 4 seconds each. "In for 4": "Inhala 4 segundos", "Вдох на 4", "Вдих на 4". Spanish names the seconds once, so 4 isn't heard as 4 times. |
| belly | panza | живот | живіт | — | Mexican children say "panza". "Belly breaths": "Respira con la panza", "Дыхание животом", "Дихання животом". |
| push-ups | lagartijas | отжимания | віджимання | — | Mexico "lagartijas" (Spain "flexiones"). "Wall push-ups": "Lagartijas en la pared", "Отжимания от стены", "Віджимання від стіни". "Push against the wall 5 times": "Empuja la pared 5 veces", "Отожмись от стены 5 раз", "Віджмися від стіни 5 разів". |
| take space | Aléjate un momento | Отойди в сторонку | Відійди вбік | — | Step away for a while. Gender-free: not ru "Побудь один" or "Побудь одна". |
| cool down (cool the body) | Refréscate | Освежись | Освіжися | — | Hold something cold, or wash in cool water. Not ru "Остынь" or uk "Охолонь", which scold an angry child. |

### Weather

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| weather | clima; tiempo | погода | погода | HB-ES p49, NL-2024-01-ES p2, HB-RU p48, NL-2024-01-UK p2 | Mexico/US say "el clima" for weather ("inclemencias del clima"); Spain says "el tiempo". |
| sunny | Soleado | Солнечно | Сонячно | — | Condition words are Weather's sky.* rows.  |
| clear (night) | Despejado | Ясно | Ясно | — |  |
| mostly sunny | Mayormente soleado | Преимущественно солнечно | Переважно сонячно | — | uk "переважно", never "преимущественно". |
| mostly clear | Mayormente despejado | Преимущественно ясно | Переважно ясно | — |  |
| partly cloudy | Parcialmente nublado | Переменная облачность | Мінлива хмарність | — |  |
| cloudy | Nublado | Облачно | Хмарно | — | uk "хмарно", not "облачно". |
| fog | Niebla | Туман | Туман | — |  |
| drizzle | Llovizna | Морось | Мряка | — | uk "мряка", not "морось". |
| rain | Lluvia | Дождь | Дощ | — |  |
| snow | Nieve | Снег | Сніг | CAL-ES p1, NL-2024-01-UK p5 | CAL-ES p1 "días de emergencia/nieve"; NL "снігові/надзвичайні дні". |
| thunderstorms | Tormentas eléctricas | Гроза | Гроза | — | es "tormenta" alone is any storm. Simple words: uk "грозово" ("Спекотно й грозово."); ru keeps "гроза". |
| wind | Viento | Ветер | Вітер | — |  |
| temperature | Temperatura | Температура | Температура | HB-RU p35 |  |
| feels like | Sensación térmica | Ощущается как | Відчувається як | — |  |
| high / low | Máxima / Mínima | Макс. / Мин. | Макс. / Мін. | — | uk "Мін." with і. The short forms: "Máx." and "Mín.", "Макс." and "Мин.", "Макс." and "Мін.". |
| sunrise | Salida del sol | Восход | Схід сонця | — | hour.sunrise is the short form for the row of hours. |
| sunset | Puesta del sol | Закат | Захід сонця | — | uk "захід", not "закат". |
| air quality | Calidad del aire | Качество воздуха | Якість повітря | AIRNOW-ES | AQI levels below agree with the noun: ru neuter (качество), uk feminine (якість). Weather's aq.* rows. |
| air quality: Good | Bueno | Хорошее | Добра | AIRNOW-ES | Spanish is EPA's own wording (its page prints "Insalubres" for red; singular is correct). |
| air quality: Moderate | Moderado | Умеренное | Помірна | AIRNOW-ES |  |
| air quality: Unhealthy for sensitive groups | Insalubre para grupos sensibles | Вредное для чувствительных групп | Шкідлива для чутливих груп | AIRNOW-ES |  |
| air quality: Unhealthy | Insalubre | Вредное | Шкідлива | AIRNOW-ES |  |
| air quality: Very unhealthy | Muy insalubre | Очень вредное | Дуже шкідлива | AIRNOW-ES |  |
| air quality: Hazardous | Peligroso | Опасное | Небезпечна | AIRNOW-ES |  |
| coat | Abrigo | Зимняя куртка | Зимова куртка | — | What to wear: Weather's clothes.* rows. ru/uk "пальто" is a dress coat; kids wear a winter jacket. A lone "Put on coat" card says "Ponerse la chamarra", "Надеть куртку", "Одягнути куртку". Use "abrigo" only where coat and jacket both appear, as in Weather. |
| jacket | Chamarra | Куртка | Куртка | — | Mexico "chamarra" (Spain "chaqueta"). |
| rain jacket | Impermeable | Дождевик | Дощовик | — |  |
| hat (winter) | Gorro | Шапка | Шапка | — | es "sombrero" is a brimmed hat; "gorra" is a cap. |
| gloves | Guantes | Перчатки | Рукавички | — | uk "рукавички", not "перчатки". Mittens: "guantes" for children ("manoplas" leans Spain), "варежки", "рукавиці". |
| scarf | Bufanda | Шарф | Шарф | — |  |
| boots | Botas | Сапоги | Чоботи | — | uk "чоботи", not "сапоги". |
| T-shirt | Playera | Футболка | Футболка | — | Mexico "playera" (Spain "camiseta"). |
| shorts | Shorts | Шорты | Шорти | — | Mexico says "shorts". |
| Dress for … weather (tier words) | helado, muy frío, frío, fresco, templado, caluroso | очень холодно, холодно, прохладно, свежо, тепло, жарко | дуже холодно, холодно, прохолодно, свіжо, тепло, спекотно | — | Tiers very cold, cold, chilly, cool, mild, warm: Weather's advice.* and simple.* rows. Each sentence is whole, to one student: "Vístete para un día frío.", "Одевайся по погоде: прохладно.", "Одягайся як на прохолодну погоду." Simple words' es very cold is "muy, muy frío". |
| forecast | pronóstico | прогноз | прогноз | — | "Hourly forecast": "Pronóstico por hora", "Почасовой прогноз", "Погодинний прогноз". "7-day forecast": "Pronóstico de 7 días", "Прогноз на 7 дней", "Прогноз на 7 днів". Mexico "pronóstico", not "previsión". |
| What to wear | Qué ponerse | Что надеть | Що вдягнути | — | Weather's card. The advice is one whole sentence per tier, to one student: "Vístete para un día frío.", "Одевайся по погоде: прохладно.", "Одягайся як на прохолодну погоду." ru puts the tier word after "Одевайся по погоде:", because an adjective inside the idiom ("по прохладной погоде") reads as a copy of English. |
| moon; moon phases | Luna; Luna nueva, Luna creciente, Cuarto creciente, Gibosa creciente, Luna llena, Gibosa menguante, Cuarto menguante, Luna menguante | Луна; Новолуние, Растущий серп, Первая четверть, Растущая луна, Полнолуние, Убывающая луна, Последняя четверть, Убывающий серп | Місяць; Молодик, Молодий місяць, Перша чверть, Місяць, що росте, Повня, Спадний місяць, Остання чверть, Старий місяць | — | New moon to waning crescent, in order. uk "Місяць, що росте" is one name, with no -ючий word. uk "місяць" is also a month. |
| from the north …; N … NW | Del norte …; N NE E SE S SO O NO | С севера …; С СВ В ЮВ Ю ЮЗ З СЗ | З півночі …; Пн ПнСх Сх ПдСх Пд ПдЗх Зх ПнЗх | — | Where the wind comes from. es west is "oeste" (O). uk "зі сходу", "із заходу". |
| gusts | ráfagas | порывы | пориви | — | "Gusts 30 mph": "Ráfagas de 30 mph", "Порывы до 48 км/ч", "Пориви до 48 км/год". |
| mph; km/h; inch; cm | mph; km/h; pulgada; cm | миль/ч; км/ч; дюйм; см | миль/год; км/год; дюйм; см | — | With English digits: "0.4 дюйма", "5 дюймов"; uk "2 дюйми", "5 дюймів", "0.4 дюйма". |
| daylight | luz del día | световой день | світловий день | — | "10 h 23 min de luz del día", "Световой день 10 ч 23 мин", "Світловий день 10 год 23 хв". |
| watches and warnings | vigilancias y avisos | предупреждения о погоде | попередження про погоду | — | The National Weather Service's own alerts. Their names and texts stay in English. The NWS writes "Vigilancia de tornado" for a watch, "Aviso de tornado" for a warning, and "advertencia" for an advisory. |
| National Weather Service | Servicio Nacional de Meteorología | Национальная метеослужба США | Національна метеослужба США | — | The U.S. weather service, by its own Spanish name. Not "Servicio Meteorológico Nacional", which is Mexico's SMN (CONAGUA). "From the National Weather Service": "Según el Servicio Nacional de Meteorología", "По данным Национальной метеослужбы США", "За даними Національної метеослужби США". |
| updated | actualizado | обновлено | оновлено | — | "Updated 7:02 AM": "Actualizado: 7:02 a.m.", "Обновлено: 7:02 утра", "Оновлено: 7:02 ранку". With a weekday, es writes it whole: "Actualizado: viernes 7:02 a.m.". |
| location (a town to show) | ubicación | местоположение | розташування | — | "Search for a town": "Buscar una ciudad", "Поиск города", "Пошук міста". ru and uk take the search row's noun. |
| take it easy (air quality) | tomarlo con calma | не перенапрягаться | не перенапружуватися | — | For children: "jugar con calma", "играть спокойно", "гратися спокійно". |
| sunrise; sunset in a narrow column | Amanecer; Atardecer | Восход; Закат | Схід; Захід | — | Weather's row of hours, at most 9 letters. Elsewhere "Salida del sol" and "Puesta del sol"; uk "Схід сонця" and "Захід сонця". |
| very cold (Simple words, K-2) | muy, muy frío | очень холодно | дуже холодно | — | Never "helado" alone at the start of a sentence, because young readers take it as ice cream. "Vístete para un día helado." is fine. |
| tonight | esta noche | этой ночью | цієї ночі | — | Weather's summary. "Clear tonight.": "Despejado esta noche.", "Этой ночью ясно.", "Цієї ночі ясно." ru and uk put it first. |
| until further notice | hasta nuevo aviso | до отмены | до скасування | — | A weather warning with no end time. |
| coldest; warmest (a tag under an hour) | Más frío; Más cálido | Холоднее всего; Теплее всего | Найхолодніше; Найтепліше | — | Weather's What to wear. |
| day before; day after; back to today | Día anterior; Día siguiente; Volver a hoy | Предыдущий день; Следующий день; К сегодняшнему дню | Попередній день; Наступний день; Назад до сьогодні | — | Weather's On a date bar. Matches the Calendar's previous and next month. |
| loading (a status) | Cargando… | Загружается… | Завантажується… | — | No "you" and no "we", as with opening. es takes the gerund, ru and uk the reflexive verb. Weather: "Cargando el clima…", "Погода загружается…", "Погода завантажується…". |
| at (a clock time) | a la 1; a las 2 | в 2 дня | о 2 дня; об 11 | — | Weather's time.at. Spanish takes la for 1 and las for every other hour. uk says об only before 11 (об одинадцятій), which has its own row, time.atEleven. |

### Games and traffic light

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| die; dice | dado; dados | кубик; кубики | кубик; кубики | — | ru "игральные кости" is formal; kids say "кубик". "Number of dice": "Número de dados", "Количество кубиков", "Кількість кубиків". |
| roll (button) | Lanzar | Бросить | Кинути | — | es "Tirar" is also common; "Lanzar" avoids the "throw away" sense. uk "Кинути", not "Бросити". |
| rolled (what the dice or D20s show) | salió; salieron | выпало | випало | — | Said after a roll: "Salió 4", "Salieron 3, 5. Suma: 8"; "Выпало: 3, 5. Сумма: 8"; "Випало: 3, 5. Сума: 8". es: the verb agrees with the number of dice, with no article, so it also works for a list. ru and uk: no gender, and no noun after the number. |
| rolling (a die or D20 in the air) | rodando | катится | котиться | — | Screen reader name of a die or D20 before it lands. |
| total (dice or D20 sum) | Suma; total | Сумма | Сума | ADM3-ES p3 | uk has one м. Amplify: "cantidad total". |
| chance (the widget's name) | azar | жребий | жереб | — | es "al azar" is at random. ru "бросить жребий" and uk "кинути жереб" are to cast lots. Not es "suerte", which is luck. Not ru "случай" or uk "випадок", which mean an incident. |
| coin | moneda | монетка | монетка | — | The word kids use: "lanzar una moneda", "подбросить монетку", "підкинути монетку". "Number of coins": "Número de monedas", "Количество монет", "Кількість монет". |
| heads; tails | cara; cruz | орёл; решка | орел; решка | — | Cara is Lincoln's face. Not Mexico's "águila o sol". On US coins the eagle is on tails, and the penny has none. Not "sello", which is South American. ru writes ё. uk has none. Counts read "Cara 4", "Орёл 4", "Орел 4". |
| flip (button) | Lanzar | Подбросить | Підкинути | — | The coin's button. Roll stays "Lanzar", "Бросить", "Кинути". Not "Voltear" or "Echar un volado". To one student, "Tap to flip" is "Toca para lanzar", "Нажми, чтобы подбросить", "Натисни, щоб підкинути". |
| flipping (a coin in the air) | en el aire | в воздухе | у повітрі | — | Screen reader name of a coin before it lands. es, ru, and uk say in the air. |
| D20 | D20 | D20 | D20 | — | A game's name, kept as written. If words are needed: "dado de 20", "двадцатигранник", "двадцятигранник". Not "dado de 20 caras", which clashes with cara. |
| shuffle | Mezclar | Перемешать | Перемішати | — | Picker "Shuffle again": "Mezclar otra vez", "Перемешать снова", "Перемішати знову". |
| list (to pick from) | lista | список | список | — | Picker's list, often a class list. "Make a list": "Hacer una lista", "Составить список", "Скласти список". "One per line": "Uno por línea", "По одному в строке", "По одному в рядку". "The list": "La lista", "Список", "Список". "To pick from" has no short noun, so es, ru, and uk say options: "Versus needs 2 to pick from": "Versus necesita 2 opciones", "Для поединка нужно 2 варианта", "Для поєдинку потрібно 2 варіанти". The widget's name, Picker, stays English, as every widget's does. |
| bracket (tournament) | torneo | турнир | турнір | — | Picker's Bracket. Kids know the tournament word, not the chart's ("cuadro de eliminatorias", "турнирная сетка", "турнірна сітка"). "Make a bracket": "Hacer un torneo", "Устроить турнир", "Влаштувати турнір". |
| match (in a bracket) | partido | матч | матч | — | "1 match left": "Queda 1 partido", "Остался 1 матч", "Залишився 1 матч". ru 1 матч, 2 матча, 5 матчей; uk 1 матч, 2 матчі, 5 матчів. |
| spin (the wheel's button) | GIRAR | КРУТИ | КРУТИ | — | In capitals, 5 letters at most. "Tap SPIN to pick": "Toca GIRAR para elegir", "Нажми КРУТИ, чтобы выбрать", "Натисни КРУТИ, щоб вибрати". |
| picked (a result) | salió; salieron | выбрано | вибрано | — | The raffle verb in Spanish ("Salió: Ana"), as in rolled. ru and uk use a colon and the neuter, so no gender: "Выбрано: Аня, Лео". As a heading, ru "Выбрано", uk "Вибрані". "All picked": "Ya se eligieron todos", "Все уже выбраны", "Усі вже вибрані". es avoids "salieron todos", which reads as people leaving. |
| versus (two names face to face) | contra | поединок | поєдинок | — | "Ava versus Leo": "Ava contra Leo", but "Поединок: Ава и Лео", "Поєдинок: Ава і Лео". "против" and "проти" take the genitive, which a typed name can't follow. |
| move on (to the next round) | avanzar | проходит дальше | проходить далі | — | Present tense with a name, so no gender: "{name} avanza", "{name} проходит дальше", "{name} проходить далі". |
| red | rojo | красный | червоний | NL-2023-10-ES p5, NL-2023-10-RU p5, NL-2023-10-UK p5 | uk "червоний"; "красний" means beautiful in old Ukrainian. |
| yellow | amarillo | жёлтый | жовтий | NL-2023-10-ES p5, NL-2023-10-RU p5, NL-2023-10-UK p5 | Write ё in ru for children (HB-RU p5 writes "ребёнку"). es "amarillo", not Spain's "ámbar". |
| green | verde | зелёный | зелений | — |  |
| blue | azul | синий | синій | — | Zones blue is "синий/синій", not light blue "голубой/блакитний". |
| traffic light | semáforo | светофор | світлофор | — |  |
| red / yellow / green light | luz roja / amarilla / verde | красный / жёлтый / зелёный свет | червоне / жовте / зелене світло | — | ru "свет" is masculine; uk "світло" is neuter. The Traffic Light shows no words in the window. |
| stop / slow / go | Alto / Despacio / Siga | Стоп / Медленно / Иди | Стоп / Повільно / Іди | COBB-ES p2 | Mexican stop signs say "ALTO" (COBB-ES p2 "ALTO/PARE", "LENTO"). The children's game is "Luz roja, luz verde". "Вперёд"/"Вперед" also work for go. |

### Noise Meter

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| goal (the loudest the room should be) | meta | цель | мета | — | The goal mark's name after a drag: "Meta", "Цель", "Мета". uk "мета", not "ціль", which is a target to hit. |
| microphone | micrófono | микрофон | мікрофон | — | "No microphone": "Sin micrófono", "Нет микрофона", "Немає мікрофона". |
| level (how loud the room is) | nivel | уровень | рівень | — | The Noise Meter says levels, never zones. "Noise level": "Nivel de ruido", "Уровень шума", "Рівень шуму". |
| just right (the room's level) | Así está bien | В самый раз | Якраз добре | — | The class reads it from across the room. It names the level. In es, each level starts with a different word. |
| getting loud | Un poco fuerte | Громковато | Гучнувато | — | A gentle nudge, never a scolding. es "fuerte" is loud, as in "habla más fuerte". |
| too loud | Muy fuerte | Слишком громко | Занадто гучно | — | Asks the class to bring it down. Never points at anyone. |
| silent (voice level) | Silencio | Тишина | Тиша | — | Voice levels name how a class talks. They show on the goal mark. |
| whisper (voice level) | Susurro | Шёпот | Шепіт | — | uk "Шепіт", not "Шопіт". |
| partner voice (voice level) | Voz en pareja | Голос в паре | Голос у парі | — | Talking with one partner. |
| group voice (voice level) | Voz de grupo | Голос в группе | Голос у групі | — | Talking in a small group. |
| quiet check | prueba de silencio | проверка тишины | перевірка тиші | — | Five seconds of quiet that set the room's quiet. "Stay quiet for 5 seconds.": "Quédense en silencio 5 segundos.", "Посидите тихо 5 секунд.", "Посидьте тихо 5 секунд." |

### Mini Browser

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| website | sitio web | сайт | сайт | — | es "sitio" alone where room is short: "Dirección del sitio". uk "сайт" takes "сайту" in the genitive: "Адреса сайту". |
| bookmark | marcador | закладка | закладка | — | A saved website, as Chrome says it. es never "favorito". "Add bookmark": "Agregar marcador", "Добавить закладку", "Додати закладку". |
| crop (a website) | Recortar | Обрезать | Обрізати | — | Use the verb. Never uk "обрізання" or ru "обрезание". Both mean circumcision. ru "обрезка" is fine: "Отменить обрезку". uk "Undo crop" says what happens: "Показати весь сайт". |
| zoom (a website's) | Zoom | Масштаб | Масштаб | — | Zoom in: "Acercar", "Увеличить", "Збільшити". Zoom out: "Alejar", "Уменьшить", "Зменшити". Reset zoom: "Restablecer zoom", "Сбросить масштаб", "Скинути масштаб". |
| refresh (a website) | Recargar | Перезагрузить | Перезавантажити | — | It loads the website again, as Chrome says it. A district app's menu row is shorter in uk: "Оновити 21DocCam". |
| tab (a browser's) | pestaña | вкладка | вкладка | — | "Open in new tab": "Abrir en otra pestaña", "Открыть в новой вкладке", "Відкрити в новій вкладці". A district app's menu row is shorter: "Открыть во вкладке", "Відкрити у вкладці". Never the screen shade's pull tab. |

### The board

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| screen shade | cortina de pantalla | шторка экрана | шторка екрана | — | The board's cover, pulled down from a tab in a top corner. Board words show English for now. "Pull it down to cover the board": "Bájala para cubrir el pizarrón", "Потяните её вниз, чтобы скрыть доску", "Потягніть її вниз, щоб сховати дошку". |

### Pictures and files

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| show (button or heading) | Mostrar | Показать | Показати | — | A heading that names what to do reads like a button. The Player's link box has the button "Show": "Mostrar", "Показать", "Показати". es takes the infinitive, like its other buttons. Keep it for the empty windows in later phases. Clock's Read the clock: "Mostrar la hora", "Показать время", "Показати час". |
| picture | imagen | картинка | картинка | — | The same three words for "image", as in the Symbol Picker. The everyday word a child reads aloud, as in picture-in-picture: "Imagen dentro de imagen", "Картинка в картинке", "Картинка в картинці". ru "изображение" and uk "зображення" are correct but formal. A pasted picture's screen reader name: "Imagen", "Картинка", "Картинка". "That picture is too large": "Esa imagen es demasiado grande", "Эта картинка слишком большая", "Ця картинка завелика". |
| photo | foto | фото | фото | — | es "foto" is feminine: "una foto HEIC… guárdala". ru and uk "фото" is neuter and never declines: "фото HEIC… сохраните его", "фото HEIC… збережіть його". |
| file | archivo | файл | файл | — | es "archivo", not Spain's "fichero". "That file is over 25 MB": "Ese archivo pesa más de 25 MB", "Этот файл больше 25 МБ", "Цей файл більший за 25 МБ". "Choose a smaller one": "Elige uno más pequeño", "Выберите поменьше", "Виберіть менший". |
| open (button); opening | Abrir…; Abriendo… | Открыть…; Открывается… | Відкрити…; Відкривається… | — | Keep the "…" when a file chooser opens. The status while a file opens has no "you": es the gerund, ru and uk the reflexive verb. |
| paste (button) | Pegar | Вставить | Вставити | — | To the teacher: "Pega un enlace", "Вставьте ссылку", "Вставте посилання". Copy: "Copiar", "Скопировать", "Скопіювати"; "Copy one first": "Primero copia una", "Сначала скопируйте картинку", "Спочатку скопіюйте її". uk names the action "вставлення": "Вставлення заблоковано", "для вставлення". uk "вставка" means a piece put in. ru says "Вставка заблокирована". |
| clipboard | portapapeles | буфер обмена | буфер обміну | — | Chrome's own names for the site permission: "Permite que 21Board use el portapapeles", "Разрешите 21Board доступ к буферу обмена", "Дозвольте 21Board доступ до буфера обміну". |
| choose (a file) | Elegir; Elige | Выбрать; Выберите | Вибрати; Виберіть | — | To the teacher: "Elige…", "Выберите…", "Виберіть…". uk "Оберіть" is also right, but every widget uses "Виберіть". |
| try another | Prueba con otra; Prueba con otro | Попробуйте другую; Попробуйте другой | Спробуйте іншу; Спробуйте інший | — | Agrees with the noun it stands for: "No se pudo abrir esa imagen. Prueba con otra.", "Не удалось открыть эту картинку. Попробуйте другую.", "Не вдалося відкрити цю картинку. Спробуйте іншу." |
| MB (megabytes) | MB | МБ | МБ | — | Cyrillic in ru and uk, with English digits: "25 МБ". es says what a file weighs: "pesa más de 5 MB". ru compares with the genitive: "больше 5 МБ". uk compares with "за": "більший за 5 МБ". |
| can’t; couldn’t (a message) | No se puede; No se pudo | Не удаётся; Не удалось | Не вдається; Не вдалося | — | How an error message opens, as Chrome and the OS say it: "No se puede mostrar ese archivo", "Не удаётся показать этот файл", "Не вдається показати цей файл"; "No se pudo abrir esa imagen", "Не удалось открыть эту картинку", "Не вдалося відкрити цю картинку". ru "Не получается" and "Не получилось" are spoken. Weather uses it too. |
| video | video | видео | відео | NL-2023-10-ES p4, NL-2023-10-RU p4, NL-2023-10-UK p4 | Mexico and the US write "video" with no accent. Spain writes "vídeo". The district writes "video" far more often. ru and uk never decline it: "это видео", "одне відео". "The video comes back when you’re online": "El video regresa cuando haya internet", "Видео вернётся, когда появится интернет", "Відео повернеться, коли з’явиться інтернет". |
| link | enlace | ссылка | посилання | NL-2023-10-ES p6, NL-2023-10-RU p6, NL-2023-10-UK p6 | District: "haga clic en los enlaces", "нажмите на ссылку", "натисніть на посилання". Write "enlace", not "liga", which Mexicans say aloud, or Google's "vínculo". To the teacher: "Copia un enlace de video", "Скопируйте ссылку на видео", "Скопіюйте посилання на відео". The Player's button "Paste link": "Pegar enlace", "Вставить ссылку", "Вставити посилання". A link from a site: "ссылка с YouTube", "посилання з YouTube". uk "посилання" is neuter: "Це не посилання на відео", "одне посилання". Brands never decline. |
| offline; no Internet | No hay internet | Нет интернета | Немає інтернету | HB-ES p7, HB-RU p4 | Said with no "you", so it fits one student, the class, or the teacher. "…when you’re online": "cuando haya internet", "когда появится интернет", "коли з’явиться інтернет". Lowercase "internet" in all three, as HB-ES p7 "del internet" and HB-RU p4. Weather uses it too. |
| folder | carpeta | папка | папка | HB-RU p34 | A Google Drive folder. "That’s a folder. Copy a link to one file.": "Es una carpeta. Copia el enlace de un solo archivo.", "Это папка. Скопируйте ссылку на один файл.", "Це папка. Скопіюйте посилання на один файл." |
| document; spreadsheet; presentation | documento; hoja de cálculo; presentación | документ; таблица; презентация | документ; таблиця; презентація | HB-ES p10, NL-2023-10-RU p7, NL-2023-10-UK p7 | Google's own names for Docs, Sheets, and Slides in each language: Documentos, Hojas de cálculo, Presentaciones; Документы, Таблицы, Презентации; Документи, Таблиці, Презентації. |
| slides | diapositivas | слайды | слайди | — | A Google Slides presentation in a short label, such as "The slides come back…" and "Remove slides". The Player keeps Google's English names, Google Slides and Google Drive, in every language. The presentation row has the names in Google's own menus. |
| list of videos; playlist | lista de videos | список видео | список відео | — | A YouTube playlist or channel, a Vimeo showcase. Plain words, not "lista de reproducción" or "плейлист". |
| video player | reproductor de video | видеоплеер | відеоплеєр | — | A screen reader name. ru and uk write it as one word, uk with є. The brand comes after it and never declines: "Reproductor de video de YouTube", "Видеоплеер YouTube", "Відеоплеєр YouTube". |
| captions (on a video) | subtítulos | субтитры | субтитри | — | The words a video says, shown on it. Plural in all three, as YouTube and Chrome have it. "Show captions": "Mostrar subtítulos", "Показывать субтитры", "Показувати субтитри". A row with a check takes the ongoing verb in ru and uk, as "Show seconds" does. |
| PDF | PDF | PDF | PDF | — | A kind of file: keep the Latin letters in every language. es "el PDF", ru and uk "этот PDF", "цей PDF", each masculine, as "archivo", "файл", "файл". The plural stays "PDF" in es, ru, and uk, so the icon "PDFs" is "PDF": "Couldn’t open that PDF. Try another one.": "No se pudo abrir ese PDF. Prueba con otro.", "Не удалось открыть этот PDF. Попробуйте другой.", "Не вдалося відкрити цей PDF. Спробуйте інший." |
| page (of a PDF) | página | страница | сторінка | — | The count under a PDF follows the Calculator's step row, without the word: "3 of 12": "3 de 12", "3 из 12", "3 з 12". A screen reader hears "Page 3 of 12": "Página 3 de 12", "Страница 3 из 12", "Сторінка 3 з 12". uk "сторінка", never "страница". |
| previous page; next page | Página anterior; Página siguiente | Предыдущая страница; Следующая страница | Попередня сторінка; Наступна сторінка | — | The screen reader names of ‹ and › under a PDF. As "Previous month" and "Next month". |
| password | contraseña | пароль | пароль | — | es "contraseña", not "clave". "That PDF needs a password. Save a copy without one.": "Ese PDF necesita contraseña. Guarda una copia sin contraseña.", "Этот PDF защищён паролем. Сохраните копию без пароля.", "Цей PDF захищено паролем. Збережіть копію без пароля." |
| short link | enlace corto | короткая ссылка | коротке посилання | — | A link such as forms.gle that hides the real address. uk "посилання" is neuter: "Це коротке посилання. Відкрийте його". |
| Google file | archivo de Google | файл Google | файл Google | — | A Doc, Sheet, Slides, Drawing, or Form. Google's name never declines and comes after the noun in ru and uk: "файл Google", "этот файл Google". The brand names Docs, Sheets, Slides, Drawings, and Forms stay English. Google's own buttons keep the names in each language's Google: Send is "Enviar", "Отправить", "Надіслати". Share is "Compartir", "Настройки доступа", "Надати доступ". |

### Calculator and math

| English | Español (MX/US) | Русский | Українська | Source | Note |
| --- | --- | --- | --- | --- | --- |
| plus; add | más; sumar | плюс; сложить | плюс; додати | ADM3-ES p19 | Spoken operators: the Calculator's say.* rows. Read "3 + 4" as "3 más 4", "3 плюс 4", "3 плюс 4". Amplify: "la suma, la resta y la multiplicación". |
| minus; subtract | menos; restar | минус; вычесть | мінус; відняти | ADM3-ES p19, ADM4-ES p22 |  |
| times; multiply | por; multiplicar | умножить на; умножить | помножити на; помножити | ADM3-ES p1 | "3 × 4": "3 por 4", "3 умножить на 4", "3 помножити на 4". |
| divided by; divide | entre; dividir | разделить на; разделить | поділити на; поділити | ADM3-ES p1 | "12 ÷ 3": "12 entre 3" (Mexican school usage), "12 разделить на 3", "12 поділити на 3". Keep ÷ and × on screen; ru/uk schools use ":" and "·", but Tyler wants English math rules. |
| equals | es igual a | равно | дорівнює | — | "3 + 4 = 7": "3 más 4 es igual a 7", "3 плюс 4 равно 7", "3 плюс 4 дорівнює 7". uk never "рівно". |
| remainder | residuo | остаток | остача | — | Mexico's textbooks say "residuo"; ADM3-ES uses "resto" only as "the rest" (p18). Russian/Ukrainian school notation is "3 (ост. 2)"; "3 R 2" stays on screen (Tyler). Read aloud: "3, residuo 2", "3, остаток 2", "3, остача 2" (say.remainder). uk "остача", never "остаток". |
| quotient | cociente | частное | частка | ADM3-ES p4 |  |
| answer | respuesta | ответ | відповідь | ADM3-ES p4 | uk "відповідь", never "ответ". |
| fraction | fracción | дробь | дріб | ADM4-ES p3 | "Show as a fraction" is the ⇄ button: "Mostrar como fracción", "Показать дробью", "Показати дробом". Read aloud: "3 sobre 4", "3 дробь 4", "3 дріб 4" (say.over). |
| mixed number | número mixto | смешанное число | мішане число | ADM4-ES p3 | Read aloud: "3 y 1 sobre 2"; "1 целая и 1 дробь 2", "3 целых и 1 дробь 2"; "1 ціла й 1 дріб 2", "3 цілих і 1 дріб 2" (say.mixed). In uk, й follows ціла (a vowel) and і follows цілих. |
| decimal | decimal; número decimal | десятичная дробь | десятковий дріб | ADM4-ES p3 | The board writes "3.5" in every language (Tyler). Mexico already uses the point; ru/uk schools write "3,5". Read aloud "3.5": es "3 punto 5"; ru/uk have no "point" reading (school form "три целых пять десятых"). The Calculator reads the point too, as it shows it. Its key is key.pt. |
| tenths | décimas | десятые | десяті | ADM4-ES p3 |  |
| percent | por ciento; porcentaje | процент | відсоток | — | ru 1 процент, 2 процента, 5 процентов; uk 1 відсоток, 2 відсотки, 5 відсотків. uk never "процент". |
| square root | raíz cuadrada | квадратный корень | квадратний корінь | — | "√9" read aloud (say.sqrt): "la raíz cuadrada de 9", "квадратный корень из 9", "квадратний корінь з 9". |
| pi | pi | пи | пі | — | The π sign stays. |
| negative | menos; negativo | минус | мінус | — | say.negative reads "negative 5". Read as "menos 5", "минус 5", "мінус 5". The adjective: "negativo", "отрицательное", "від’ємне". es "menos" also reads − between numbers: "2 menos menos 3". |
| equation | ecuación | уравнение | рівняння | ADM3-ES p4 | Amplify labels "ecuación:" and "respuesta:" on student pages. |
| expression | expresión | выражение | вираз | ADM3-ES p3 |  |
| number | número | число | число | ADM3-ES p3 | ru/uk "цифра" means a digit only. |
| all clear (AC key) | Borrar todo | Очистить всё | Очистити все | — | Key name: key.ac. The key keeps its "AC" label. |
| problem (a calculation) | operación | пример | приклад | — | 2 + 3 × 4. Not a word problem (problema, задача, задача). "Change this problem": "Cambiar esta operación", "Изменить этот пример", "Змінити цей приклад". |
| step (of a worked problem) | paso | шаг | крок | — | "Step 2 of 5": "Paso 2 de 5", "Шаг 2 из 5", "Крок 2 з 5". "Next step": "Siguiente paso", "Следующий шаг", "Наступний крок". |
| digit | dígito | цифра | цифра | — | "up to 15 digits": "hasta 15 dígitos", "до 15 цифр", "до 15 цифр". |
| parentheses | paréntesis | скобки | дужки | — | Read aloud: "abre paréntesis", "открыть скобку", "відкрити дужку". uk never "скобки". |
| power; exponent | potencia | степень | степінь | — | "2 to the power of 4": "2 elevado a 4", "2 в степени 4", "2 у степені 4". ru степень is feminine, uk степінь masculine: "корень 4-й степени", "корінь 4-го степеня". |
| root; cube root | raíz; raíz cúbica | корень; кубический корень | корінь; кубічний корінь | — | "the 4th root of 16": "la raíz de índice 4 de 16", "корень 4-й степени из 16", "корінь 4-го степеня з 16". |
| squared; cubed | al cuadrado; al cubo | в квадрате; в кубе | у квадраті; у кубі | — |  |
| percent of | por ciento de | процент от | відсоток від | — | "10% of 50": "10% de 50", "10% от 50", "10% від 50". The word shows in italics in the problem. |
| point (the decimal point) | punto | точка | крапка | — | The . key. Every language types a point (Tyler). |
| opposite (of a number) | opuesto | противоположное число | протилежне число | — | The ± key, and −(−3) = 3. |
| left to right | de izquierda a derecha | слева направо | зліва направо | — | The order of operations. |
| history (a list of earlier ones) | historial | история | історія | — | The Calculator's History panel. |
| repeating (decimal) | periódico | в периоде | у періоді | — | "0.16 with 6 repeating": "0.16 con 6 periódico", "0.16, 6 в периоде", "0.16, 6 у періоді". |
| real (number) | real | действительный | дійсний | — | "No real answer": "No hay respuesta real", "Нет действительного ответа", "Немає дійсної відповіді". |
| put in (a number), to one student | Escribe | Впиши | Впиши | — | "Put a number after +.": "Escribe un número después de +.", "Впиши число после +.", "Впиши число після +.". |
<!-- /glossary:words -->

## What we couldn't find

- **The current handbooks.** ccsd21.org/handbook/ links 2025-26 handbooks per school in English, Spanish,
  Russian, and Ukrainian, but only as FlipHTML5 flipbooks (online.fliphtml5.com/ccsd21/…). Their text can't be
  read outside the viewer, so there is no Ukrainian handbook text here. The Spanish and Russian handbook rows come
  from the 2016-17 PDFs.
- **Any district text written for students.** Every CCSD21 document is for families. The "you" choice for
  children rests on Amplify (Spanish) and common practice (Russian, Ukrainian).
- **Classroom-board words in district documents.** No CCSD21 use of timer, stopwatch, lap, record, dice,
  roll, feelings or Zones words, traffic light words, line up, clean up, or weather words beyond weather,
  snow, cold, and temperature. Those rows are marked "—".
- **Russian and Ukrainian math words.** Amplify has no Russian or Ukrainian editions. The math rows in
  Russian and Ukrainian are standard school terms. Amplify's two units never say "remainder" ("residuo") or "percent".
- **Spanish and English fee waiver PDFs.** Cloudflare refused them (403) after retries. The Polish one was not
  tried. The Russian one was read.
- **Newsletters from 2024-25 on.** They're Smore pages labeled English only. Not opened in other languages.
- **Zones of Regulation in Russian or Ukrainian.** No source found. The Spanish rows lean on two non-CCSD21
  handouts (Cobb County, Boston Medical Center).
- **A district glossary or style guide** for translators. The Language Services pages
  (https://ccsd21.org/educational-services/) list staff, not resources.
