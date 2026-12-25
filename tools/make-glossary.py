#!/usr/bin/env python3
# Builds tools/glossary.json and the tables of docs/GLOSSARY.md from one list, the add() lines below.
#
#   python3 tools/make-glossary.py     after changing the list. Prints the number of entries.
#
# It rewrites only what sits between the marker comments in docs/GLOSSARY.md: the legend and the words. No
# dependencies.
import json, os, re

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GD = 'https://drive.google.com/file/d/%s/view'
SRC = {
  'CAL-EN': 'https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-ENG.pdf',
  'CAL-ES': 'https://ccsd21.org/wp-content/uploads/2026/04/2026-2027-Academic-Calendar-SPA-1.pdf',
  'CAL-RU': 'https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-RUS.pdf',
  'CAL-UK': 'https://ccsd21.org/wp-content/uploads/2026/02/2026-2027-Academic-Calendar-UKR.pdf',
  'HB-ES': 'https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookSpanish.pdf',
  'HB-RU': 'https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookRussian.pdf',
  'HB-EN': 'https://ccsd21.org/wp-content/uploads/2017/04/1617ParentStudentHandbookEnglish.pdf',
  'FEE-RU': 'https://ccsd21.org/wp-content/uploads/2026/07/FY27-CEP-Fee-Waiver-Letter-and-Application-RUSSIAN.pdf',
  'NL-2023-10-ES': GD % '1kF_RBmMaYG7osDDYSBVjl7au_G3iJ5em',
  'NL-2023-10-RU': GD % '1UA0htY37lz7dwua55YO33E-od4WvlykI',
  'NL-2023-10-UK': GD % '16jX2LXH6mrKVl5c2JmJ44TH_0A0i4r1i',
  'NL-2023-11-ES': GD % '17ADNXzXwmDAS8jFyPTUXV00yYdLogeH4',
  'NL-2023-11-UK': GD % '1COeb0xeArWg8skd7uLt1Ban-vZYiLDhn',
  'NL-2023-12-RU': GD % '1o_ofticGT58XTEfj5ssaJLA_6KL1bpNw',
  'NL-2023-12-UK': GD % '1C16oXBtffp_afW8qa9nsTeXULkOtuxOO',
  'NL-2024-01-ES': GD % '1BZh_BBiQDrKcqEksTkADQ7QDHOAK-55x',
  'NL-2024-01-UK': GD % '1ASmp2DPmkEc8FYFAI-wAEj-nVdsaymNy',
  'NL-2024-02-ES': GD % '1LqJ11Fl9dbgR5j-PHqfysWoc9sYM3sSJ',
  'NL-2024-02-RU': GD % '1UKCq9-hWT09FSm677AX89PzhM6mSJYgB',
  'NL-2024-02-UK': GD % '1TKC-Q0BDE2JSqeIQs3E0C5CmSuWVBugW',
  'NL-2024-04-ES': GD % '1UHR9tPrdgNOdg8Phk4IenSpU0bmsDwIM',
  'NL-2024-04-RU': GD % '1jE_uQy8gLoP_P-d9m7D9LD4GkW7BtFYf',
  'ADM3-ES': 'https://amplify.com/wp-content/uploads/2025/09/ADM-3-4-caregiver-unit-overview-1E-ES.pdf',
  'ADM4-ES': 'https://amplify.com/wp-content/uploads/2025/09/ADM-4-4-caregiver-unit-overview-1E-ES.pdf',
  'AIRNOW-ES': 'https://www.airnow.gov/aqi/aqi-basics-in-spanish/',
  'COBB-ES': 'https://media.cobbk12.org/media/WWWCobb/medialib/zonesofregulation_parentresource_english-spanish_spanishrevised.1a4a16134473.pdf',
  'BMC-ES': 'https://www2.bmc.org/sites/default/files/Patient_Care/Specialty_Care/Pediatrics%20-%20Autism/resources/Zonas%20de%20regulaci%C3%B3n%20emocional.pdf',
}
SRC_DESC = {
  'CAL-EN': 'CCSD21 2026-27 academic calendar, English (2 pages)',
  'CAL-ES': 'CCSD21 2026-27 academic calendar, Spanish (2 pages, human translation)',
  'CAL-RU': 'CCSD21 2026-27 academic calendar, Russian (2 pages, human but careless)',
  'CAL-UK': 'CCSD21 2026-27 academic calendar, Ukrainian (2 pages, good human translation)',
  'HB-ES': 'CCSD21 Parent-Student Handbook 2016-17, Spanish (53 pages, human translation)',
  'HB-RU': 'CCSD21 Parent-Student Handbook 2016-17, Russian (51 pages, human translation)',
  'HB-EN': 'CCSD21 Parent-Student Handbook 2016-17, English',
  'FEE-RU': 'CCSD21 FY27 fee waiver letter and application, Russian (3 pages)',
  'NL-*': 'CCSD21 Family Newsletter, 2023-24, Google Drive PDFs (machine translated; weak evidence)',
  'ADM3-ES': 'Amplify Desmos Math, grade 3 unit 4 caregiver overview, Spanish (29 pages)',
  'ADM4-ES': 'Amplify Desmos Math, grade 4 unit 4 caregiver overview, Spanish (29 pages)',
  'AIRNOW-ES': 'EPA AirNow, AQI basics in Spanish (US government)',
  'COBB-ES': 'Cobb County (GA) schools, Zones of Regulation parent resource, English-Spanish (not CCSD21)',
  'BMC-ES': 'Boston Medical Center, Zonas de regulación emocional, 2015 (not CCSD21)',
}

NONE = 'none (no CCSD21 or Amplify use found; standard usage)'

G = []
def add(cat, en, es, ru, uk, src, note):
    G.append(dict(cat=cat, en=en, es=es, ru=ru, uk=uk, src=src, note=note))

C = 'School and people'
add(C, 'school', 'escuela', 'школа', 'школа', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'],
    'Calendars: "Escuela Primaria", "Начальная школа", "Початкова школа".')
add(C, 'class (the group of students)', 'clase; grupo', 'класс', 'клас', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'],
    'Mexican teachers call their class "el grupo". A lesson is "clase" (es), "урок" or "занятие" (ru), "урок" or "заняття" (uk). ru/uk "класс/клас" also means grade.')
add(C, 'classroom', 'salón de clases', 'класс', 'клас; класна кімната', ['HB-ES p4', 'HB-RU p5'],
    'District: "en el salón de clases", "с учащимися в классе". "Aula" is Spain-leaning and formal; it shows up only in the machine-translated newsletter (NL-2023-11-ES p2).')
add(C, 'teacher', 'maestro; maestra', 'учитель; учительница', 'учитель; учителька', ['HB-ES p4', 'HB-RU p5', 'CAL-UK p1'],
    'Mexico says "maestro/maestra" in K-8, not "profesor". Ukrainian swaps у/в by sound: "Учитель" at the start, "до вчителя" after a vowel (CAL-UK p1 "вчительські").')
add(C, 'student', 'estudiante; alumno', 'ученик; ученица', 'учень; учениця', ['HB-ES p4', 'HB-RU p4', 'NL-2023-10-UK p2'],
    'District writes "estudiantes" (es) and formal "учащиеся" (ru). For K-8 kids use ru "ученик", uk "учень" (NL "учнів"). uk "студент" means a college student; the machine newsletters misuse it.')
add(C, 'homeroom teacher', 'maestro del salón', 'классный руководитель', 'класний керівник', ['HB-ES p4', 'HB-RU p5'],
    'Both from the handbook sign-off form.')
add(C, 'friend', 'amigo; amiga', 'друг; подруга', 'друг; подруга', ['ADM3-ES p3'],
    'Zones idea "Help a friend": "Ayuda a un amigo", "Помоги другу", "Допоможи другові".')
add(C, 'group', 'grupo', 'группа', 'група', ['CAL-ES p2', 'CAL-RU p2', 'NL-2023-12-UK p7'],
    'Plurals: ru 1 группа, 2 группы, 5 групп; uk 1 група, 2 групи, 5 груп. "Make 3 groups": "Hacer 3 grupos", "Сделать 3 группы", "Створити 3 групи".')
add(C, 'team', 'equipo', 'команда', 'команда', ['HB-ES p38', 'HB-RU p12', 'NL-2023-10-UK p2'],
    '"Deportes de equipo", "командных видах спорта".')
add(C, 'turn', 'turno', 'ход; очередь', 'хід; черга', [],
    '"Your turn": "Es tu turno", "Твой ход", "Твій хід". "Take turns": "Turnarse", "По очереди", "По черзі".')
add(C, 'absent (out today)', 'ausente', 'отсутствует; отсутствующие', 'немає; відсутні', [],
    'In Picker\'s Absent…, a word under one student\'s name must fit anyone: es "Ausente", ru the verb "Отсутствует", uk "Немає", as at roll call ("відсутній" and "відсутня" have a gender). Plurals have none: "Ausentes…", "Отсутствующие…", "Відсутні…". "2 absent": "2 ausentes", "Отсутствуют: 2", "Відсутніх: 2". "Tap who\'s absent", to the teacher: "Toca a los ausentes", "Отметьте отсутствующих", "Позначте відсутніх".')
add(C, 'winner', 'ganador; ganadora', 'победитель; победительница', 'переможець; переможниця', [],
    'Gendered in all three, and the board does not know a name\'s gender. Prefer a verb: "{name} wins" as "¡Gana {name}!", "Побеждает {name}!", "Перемагає {name}!". Ukrainian puts names in the vocative when you speak to someone ("Аню"); a name the teacher typed cannot be inflected, so avoid direct address with a name.')
add(C, 'name / names', 'nombre; nombres', 'имя; имени; имён', 'ім’я; імені; імен', [],
    'ru 1 имя, 2 имени, 5 имён; uk 1 ім’я, 2 імені, 5 імен. "8 names": "8 nombres", "8 имён", "8 імен".')
add(C, 'grade (school level)', 'grado', 'класс', 'клас', ['CAL-ES p2', 'ADM3-ES p1', 'CAL-RU p2', 'CAL-UK p2'],
    'Ordinals: es "3.er grado", "2.º grado" (Amplify style); ru "3-й класс"; uk "3-й клас". District: "Grados 1-8", "1-8 классы", "1–8 класи".')
add(C, 'kindergarten', 'kínder', 'подготовительный класс', 'підготовчий клас', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'],
    'District es writes "Kinder" (RAE: "kínder"). CAL-RU keeps the English word "Kindergarten". CAL-UK says "дитячий садок", which means daycare. On the board, "K" works in all four.')
add(C, 'preschool / Pre-K', 'preescolar', 'дошкольная программа (Pre-K)', 'дошкільна програма (Pre-K)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'],
    'ru/uk calendars keep "Pre-K" in Latin letters (CAL-RU also writes "Пре-K"). Keep дошкольная and дошкільна for Pre-K only, so it never reads as kindergarten. The localization guide gives these words.')
add(C, 'parents / guardians', 'padres; tutores', 'родители; опекуны', 'батьки; опікуни', ['HB-ES p10', 'HB-RU p10', 'NL-2023-11-UK p3'],
    'District: "padres/tutores", "родителям или опекунам", "батьків/опікунів". uk "батьки" is plural only.')

C = 'Time and schedule'
add(C, 'schedule', 'horario', 'расписание', 'розклад', ['CAL-ES p1', 'CAL-UK p1'],
    'Calendars: "HORARIO ESCOLAR", "РОЗКЛАД НАВЧАЛЬНОГО ДНЯ". CAL-RU p1 says "УЧЕБНЫЕ ЧАСЫ" (school hours).')
add(C, 'day / days', 'día; días', 'день; дня; дней', 'день; дні; днів', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'],
    'ru 1 день, 2 дня, 5 дней; uk 1 день, 2 дні, 5 днів.')
add(C, 'week', 'semana', 'неделя', 'тиждень', ['HB-ES p4', 'HB-RU p5', 'NL-2023-10-UK p2'],
    'False friend: uk "неділя" means Sunday. Never write "неделя" in Ukrainian.')
add(C, 'today', 'hoy', 'сегодня', 'сьогодні', ['NL-2023-10-ES p4', 'NL-2023-10-RU p4', 'NL-2023-10-UK p4'], '')
add(C, 'tomorrow', 'mañana', 'завтра', 'завтра', [], 'es "mañana" also means "morning".')
add(C, 'yesterday', 'ayer', 'вчера', 'учора', [], 'uk "учора" and "вчора" are both standard; use "Учора" at the start of a label.')
add(C, 'now', 'ahora', 'сейчас', 'зараз', [], 'Clock "Now" button and Weather "Now" column. uk "зараз", never "сейчас".')
add(C, 'morning', 'mañana; por la mañana', 'утро; утром', 'ранок; вранці', ['CAL-ES p2', 'CAL-UK p2'],
    'Greeting: "Buenos días", "Доброе утро", "Доброго ранку". CAL-ES p2 "Clases solo por la Mañana". CAL-UK p2 writes "до обіду" (before lunch) for AM.')
add(C, 'afternoon', 'tarde; por la tarde', 'день; после обеда', 'день; після обіду', ['CAL-UK p2'],
    'Greeting: "Buenas tardes", "Добрый день", "Добрий день". CAL-UK p2 "(після обіду)" for PM. CAL-RU p2 leaves "AM" and "PM" in English.')
add(C, 'a.m. / p.m.', 'a.m.; p.m.', 'ночи; утра; дня; вечера', 'ночі; ранку; дня; вечора', ['CAL-ES p1', 'NL-2023-10-ES p6', 'CAL-RU p2'],
    'Spanish as Intl es-US and es-MX write it ("2:50 p.m.") and as CAL-ES p1 prints it ("9 a.m. to 3:30 p.m."). With no space it never breaks across a line on the Clock\'s Teaching face. RAE and NL-2023-10-ES p6 space it, a. m. The Clock\'s Time in words says it in full: de la madrugada 0:00-3:59, de la mañana, de la tarde, and de la noche, as Russian and Ukrainian split the day. Russian and Ukrainian say the part of the day after a 12-hour time: ночи and ночі 0:00-3:59, утра and ранку 4:00-11:59, дня 12:00-17:59, вечера and вечора 18:00-23:59 ("2:50 дня", "9:05 ранку"). Only the Clock\'s LCD and LED lights keep AM and PM, in Latin letters, as CAL-RU p2 prints them.')
add(C, 'hour / hours', 'hora; horas', 'час; часа; часов', 'година; години; годин', ['HB-ES p15', 'HB-RU p9', 'NL-2023-11-UK p6'],
    'ru/uk need four plural forms: one (1, 21), few (2-4), many (5-20, 0), other (1.5): ru час/часа/часов/часа, uk година/години/годин/години. Short: "h", "ч", "год". uk "час" means time and "годинник" means clock.')
add(C, 'minute / minutes', 'minuto; minutos', 'минута; минуты; минут', 'хвилина; хвилини; хвилин', ['NL-2024-02-ES p4', 'NL-2024-02-RU p4', 'NL-2024-02-UK p4'],
    'After "for" ru/uk take the accusative: "1 минуту", "1 хвилину" ("Sit quietly for 2 minutes": "Siéntate en silencio 2 minutos", "Посиди тихо 2 минуты", "Посидь тихо 2 хвилини"). Other (1.5): "минуты", "хвилини". Short: "min", "мин", "хв" (uk is not "мин").')
add(C, 'second / seconds', 'segundo; segundos', 'секунда; секунды; секунд', 'секунда; секунди; секунд', [],
    'Short: "s", "с", "с". Same four plural slots as minute. With hundredths, such as 3.45 or 1.00: segundos, секунды, секунди (the decimal form).')
add(C, 'timer', 'temporizador', 'таймер', 'таймер', [],
    'Apple es-MX Clock says "Temporizador". "Cronómetro" is the stopwatch.')
add(C, 'stopwatch', 'cronómetro', 'секундомер', 'секундомір', [], 'uk "секундомір", not "секундомер".')
add(C, 'clock', 'reloj', 'часы', 'годинник', [], 'ru "часы" is plural only. uk "годинник" (not "часи").')
add(C, 'time on a clock; how long', 'la hora; el tiempo', 'время', 'час', [],
    '"Show the time": "Mostrar la hora", "Показать время", "Показати час". "Choose the time": "Elige la hora". How long is el tiempo: Stopwatch "Tiempo oculto". Russian and Ukrainian use one word for both.')
add(C, 'hide (the time)', 'ocultar', 'скрыть', 'сховати', [],
    'Clock\'s Read the clock "Hide the time": "Ocultar la hora", "Скрыть время", "Сховати час". Stopwatch "Time hidden": "Tiempo oculto", "Время скрыто", "Час сховано". One verb for hide in every widget.')
add(C, 'noon; midnight', 'mediodía; medianoche', 'полдень; полночь', 'полудень; північ', [],
    'The Clock\'s Words line, lowercase. uk північ also means north.')
add(C, 'o\'clock', 'en punto', 'час; часа; часов', 'година', [],
    '"las diez en punto", "la una en punto". Hours take the article: la una, las dos. ru 1:00 is "час", as in "час ночи"; два, три, четыре часа; пять to одиннадцать часов. uk uses the feminine order word: "перша година", "десята година".')
add(C, 'quarter past; half past; quarter to', 'y cuarto; y media; cuarto para', 'четверть; половина; без четверти', 'чверть на; пів на; за чверть', [],
    'Mexico says "cuarto para las once", not Spain\'s "las once menos cuarto". After the hour, ru and uk name the hour under way: 10:15 "четверть одиннадцатого", "чверть на одинадцяту"; 10:30 "половина одиннадцатого", "пів на одинадцяту"; 12:30 "половина первого". Before it: 9:45 "без четверти десять"; 10:45 "за чверть одинадцята".')
add(C, 'five twenty-seven', 'las cinco veintisiete', 'пять двадцать семь', 'п’ята двадцять сім', [],
    'The time as a digital clock says it, in the Clock\'s Words line. The hour, the minutes, and the part of the day: "five twenty-seven p.m.", "las cinco veintisiete de la tarde", "пять двадцать семь дня", "п’ята двадцять сім дня". Minutes 1 to 9: "five oh five", "las cinco y cinco", "пять ноль пять", "п’ята нуль п’ять". ru and uk minutes take the feminine, for минута and хвилина: "час двадцать одна", "перша двадцять одна". With 24-hour time: "seventeen hundred", "las diecisiete en punto", "семнадцать часов", "сімнадцята година".')
add(C, 'set the clock to (a time); yes!', 'pon el reloj a las; ¡Sí!', 'покажи на часах; Верно!', 'покажи на годиннику; Правильно!', [],
    'The Clock\'s Set the clock, to students: tú, ты, and ти. es takes la for 1 o\'clock: "Pon el reloj a la 1:30", "a las 4:30". The cheer, then the time: "¡Sí! El reloj marca las 4:30", "Верно! Часы показывают 4:30", "Правильно! Годинник показує 4:30".')
add(C, 'clock hand', 'manecilla', 'стрелка', 'стрілка', [],
    '"Arrastra una manecilla". ru and uk also mean an arrow, so next to arrow keys say "стрелку часов", "стрілку годинника".')
add(C, 'arrow keys', 'teclas de flecha', 'клавиши со стрелками', 'клавіші зі стрілками', [],
    'Clock "Drag a hand or use the arrow keys".')
add(C, 'hours up; hours down; minutes up; minutes down', 'Adelantar la hora; Atrasar la hora; Adelantar los minutos; Atrasar los minutos', 'Час вперёд; Час назад; Минуты вперёд; Минуты назад', 'Година вперед; Година назад; Хвилини вперед; Хвилини назад', [],
    'The Clock\'s set-time arrows. es Adelantar and Atrasar, as for setting a clock. ru singular Час, since "Часы" reads as the clock.')
add(C, 'Set (badge while choosing a time)', 'Ajuste', 'Выбор', 'Вибір', [],
    'The Clock\'s badge while the teacher picks a time. es is the word clocks and appliances print for set mode. 8 letters at most.')
add(C, 'calendar', 'calendario', 'календарь', 'календар', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'], '')
add(C, 'start (button)', 'Iniciar', 'Старт', 'Старт', [],
    'Plain "begin": "Empezar", "Начать", "Почати". Buttons: Spanish infinitive; ru/uk a noun or infinitive, as phone clock apps do.')
add(C, 'stop (button)', 'Detener', 'Стоп', 'Стоп', [], 'A shouted "Stop!" in a game or on a sign is es "¡Alto!" (see stop/slow/go).')
add(C, 'pause', 'Pausar', 'Пауза', 'Пауза', [], 'The title bar status "Paused" stays English (answers.md Q1).')
add(C, 'resume', 'Reanudar', 'Продолжить', 'Продовжити', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'],
    'Button words above. The calendars\' "classes resume" is "Regreso a Clases", "Уроки начинаются снова", "Відновлення занять".')
add(C, 'reset', 'Restablecer', 'Сбросить', 'Скинути', [],
    'es "Reiniciar" means restart; Apple es-MX stopwatch uses "Restablecer". uk "Скинути", not "Сбросить".')
add(C, 'undo', 'Deshacer', 'Отменить', 'Скасувати', [],
    'uk "Скасувати" is also "Cancel"; if both sit on one screen, make Cancel "Закрити" or rephrase. Avoid "Відмінити" (a Russism in this sense). Said after it happens: "Se deshizo el cambio", "Отменено", "Скасовано". The button stays "Deshacer".')
add(C, 'cancel', 'Cancelar', 'Отмена', 'Скасувати', [], '')
add(C, 'start over', 'Empezar de nuevo', 'Начать заново', 'Почати знову', [], 'Picker, Zones, Task Timer, and First/Then "Start over".')
add(C, 'tap', 'tocar; Toca', 'нажать; Нажми; Нажмите', 'натиснути; Натисни; Натисніть', [],
    'One student: "Toca", "Нажми", "Натисни". The teacher, or anyone at a mouse: "Toca", "Нажмите", "Натисніть". The whole class: "Toquen", "Нажмите", "Натисніть". Not Spain\'s "Pulsa". A title tooltip shows only with a mouse, so it takes the teacher form: "Toca para lanzar", "Нажмите, чтобы бросить", "Натисніть, щоб кинути". Notes too: "Toca para editar", "Нажмите, чтобы изменить", "Натисніть, щоб змінити". Phones say "Коснитесь" and "Торкніться"; children know "нажми" and "натисни" better.')
add(C, 'press (a key)', 'Presiona', 'Нажми', 'Натисни', [],
    '"Press = to work it out.": "Presiona = para resolver la operación.", "Нажми =, чтобы решить.", "Натисни =, щоб розв’язати." On-screen buttons still take "Toca" (see tap).')
add(C, 'edit', 'editar', 'изменить', 'змінити', [],
    '"Tap to edit": "Toca para editar", "Нажмите, чтобы изменить", "Натисніть, щоб змінити". ru "редактировать" and uk "редагувати" are longer and bookish. "Edit schedule": "Editar horario", "Изменить расписание", "Змінити розклад". "Edit list": "Editar lista", "Изменить список", "Змінити список".')
add(C, 'type (text)', 'escribir; Escribe', 'написать; Напишите', 'написати; Напишіть', [],
    '"Type a note…": "Escribe una nota…", "Напишите заметку…", "Напишіть нотатку…". All three say write, as apps do. Not es "teclear". ru "Введите" is bookish.')
add(C, 'clear (empty it)', 'borrar; borrada', 'очистить; очищена', 'очистити; очищено', [],
    '"Note cleared.": "Nota borrada.", "Заметка очищена.", "Нотатку очищено." Same verbs as the AC key: "Borrar todo", "Очистить всё", "Очистити все".')
add(C, 'alarm (a timer\'s end sound)', 'alarma', 'сигнал', 'сигнал', [],
    '"Stop alarm": "Detener alarma", "Выключить сигнал", "Вимкнути сигнал". "Stop the alarm to continue": "Detén la alarma para seguir", "Выключи сигнал, чтобы продолжить", "Вимкни сигнал, щоб продовжити". ru not "будильник", a wake-up clock.')
add(C, 'time left', 'quedan; restante', 'осталось', 'залишилося', [],
    '"Total left: 12:34": "Quedan en total: 12:34", "Всего осталось: 12:34", "Усього залишилося: 12:34". Before a box: "Tiempo restante:", "Осталось:", "Залишилося:".')
add(C, 'running; paused (a timer\'s state)', 'en marcha; en pausa', 'идёт; на паузе', 'триває; на паузі', [],
    'Inside a window. The title bar\'s Running and Paused stay English. Not the Pause button: "Pausar", "Пауза", "Пауза".')
add(C, 'add (to a list)', 'agregar', 'добавить', 'додати', [],
    'Not the math "sumar", "сложить" (see plus; add). "Add activity": "Agregar actividad", "Добавить занятие", "Додати заняття". Mexico "agregar", not "añadir".')
add(C, 'delete', 'Eliminar', 'Удалить', 'Видалити', [], 'A ✕ that removes a row.')
add(C, 'To Do (a list)', 'Pendientes', 'Список дел', 'Список справ', [],
    'To Do\'s list, for screen readers. The widget\'s name stays English in the Widget Picker.')
add(C, 'item (on a To Do list)', 'pendiente', 'дело', 'справа', [],
    '"Add item": "Agregar pendiente", "Добавить дело", "Додати справу". "New item": "Nuevo pendiente", "Новое дело", "Нова справа". es, ru, and uk match the list\'s name, "Pendientes", "Список дел", and "Список справ". Not "tarea", which a Mexican class reads as homework. Not "задача", which sounds like work or a math problem.')
add(C, 'check; checked (a box)', 'marcar; marcada', 'отметить; отмеченный', 'позначити; позначений', [],
    '"Clear checked items?": "¿Borrar los pendientes marcados?", "Удалить отмеченные дела?", "Видалити позначені справи?". Same verbs as "Mark done" (see done; finished).')
add(C, 'uncheck (a box)', 'desmarcar', 'снять отметку', 'зняти позначку', [],
    'To Do\'s menu row Uncheck all stays English for now. When it moves: "Desmarcar todo", "Снять все отметки", "Зняти всі позначки".')
add(C, 'close (a panel or picker)', 'Cerrar', 'Закрыть', 'Закрити', [],
    'The ✕ of the Symbol Picker (b21.emoji.close). Each widget has its own row until the SDK has a common word for it.')
add(C, 'search', 'Buscar', 'Поиск', 'Пошук', [],
    '"Search symbols": "Buscar símbolos", "Поиск символов", "Пошук символів". "Search cards": "Buscar tarjetas", "Поиск карточек", "Пошук карток". "No matches": "Sin resultados", "Ничего не найдено", "Нічого не знайдено". "Search for a town": "Buscar una ciudad", "Поиск города", "Пошук міста".')
add(C, 'recent (a picker\'s first tab)', 'Recientes', 'Недавние', 'Нещодавні', [],
    'First/Then Board\'s card picker and the Symbol Picker: the ones used last, newest first. A plural that fits cards or emoji.')
add(C, 'Symbol Picker', 'Galería de símbolos', 'Галерея символов', 'Галерея символів', [],
    'Where a teacher picks an emoji or a picture of their own. Called the emoji picker until 2026.12.25-5. Named like the Widget Picker: "Galería de widgets", "Галерея виджетов", "Галерея віджетів". A symbol is an emoji or a picture: "símbolo", "символ", "символ".')
add(C, 'mine (the Symbol Picker\'s tab)', 'Mías', 'Мои', 'Мої', [],
    'The teacher\'s own images. A plural that fits imágenes, картинки, and картинки. "Add image…": "Agregar imagen…", "Добавить картинку…", "Додати картинку…".')
add(C, 'signs (the Symbol Picker\'s last tab)', 'Signos', 'Знаки', 'Знаки', [],
    'Hearts, arrows, plus, question marks, and flags. Called Symbols until 2026.12.25-6. "Search symbols" searches every tab, so no one tab is Symbols.')
add(C, 'emoji', 'emoji', 'эмодзи', 'емодзі', [],
    'Spanish plural "emojis", as in "3 emojis". Russian and Ukrainian stay the same. uk "емодзі", not "емоджі". The Faces tab is "Caritas", "Смайлики", "Смайлики".')
add(C, 'next', 'Siguiente', 'Далее; следующий', 'Далі; наступний', ['HB-ES p15', 'HB-RU p15', 'NL-2023-10-UK p5'],
    'Button: "Siguiente", "Далее", "Далі". Adjective: "el próximo año", "следующий учебный год", "наступного тижня". uk never "следующий". "Next: Art": "Siguiente: Art", "Далее: Art", "Далі: Art".')
add(C, 'previous', 'Anterior', 'Назад; предыдущий', 'Назад; попередній', [],
    '"Previous month": "Mes anterior", "Предыдущий месяц", "Попередній місяць".')
add(C, 'back (button)', 'Atrás', 'Назад', 'Назад', [],
    'The Calculator\'s ‹ step button and Weather\'s Back. There is no common word for it, so each widget has its own row.')
add(C, 'show all', 'Mostrar todo', 'Показать всё', 'Показати все', [], 'The Calculator\'s step button. uk все after a vowel.')
add(C, 'month', 'mes', 'месяц', 'місяць', [],
    '"Previous month" and "Next month": "Mes anterior", "Mes siguiente"; "Предыдущий месяц", "Следующий месяц"; "Попередній місяць", "Наступний місяць".')
add(C, 'done; finished', '¡Listo!; terminado', 'Готово!', 'Готово!', [],
    'The button is "Listo", "Готово", "Готово", with no ¡! or !: the common word b21.done. "Mark done": "Marcar como listo", "Отметить, что готово", "Позначити як готове". "All done!": "¡Todo listo!", "Всё готово!", "Усе готово!".')
add(C, 'ready', 'listo; lista', 'готов; готова', 'готовий; готова', ['BMC-ES p1'],
    'Gendered. Zones\' Ready to learn takes no gender in any language: "Ganas de aprender", "Готовность учиться", "Готовність учитися". BMC-ES p1 says "Listo para aprender".')
add(C, 'time\'s up', '¡Se acabó el tiempo!', 'Время вышло!', 'Час сплив!', [],
    'uk "Час сплив" is the native idiom; "Час вийшов" copies Russian.')
add(C, 'almost done (time nearly up)', 'Queda poco tiempo', 'Осталось немного', 'Залишилося трохи', [], 'Timer warning: the time, not a task, is nearly up. Title bar stays English (Q1).')
add(C, 'lap', 'vuelta', 'круг', 'коло', [], '"Lap 3": "Vuelta 3", "Круг 3", "Коло 3". "Fastest lap": "Vuelta rápida", "Лучший круг", "Найшвидше коло", the racing terms. Short tags: "Rápida", "Лучший", "Найшвидше". "Vuelta más rápida" (17) and "Самый быстрый круг" (18) are longer than the Lap list\'s tag allows (14), and the window would grow.')
add(C, 'run (one try at the record)', 'intento', 'попытка', 'спроба', [],
    'Stopwatch "Next run", "This run", "New run": "Próximo intento", "Este intento", "Nuevo intento"; "Следующая попытка", "Эта попытка станет рекордом", "Новая попытка"; "Наступна спроба", "Ця спроба", "Нова спроба". A try at the class\'s record, for any routine. Not a lap (vuelta, круг, коло) or a race (carrera, забег).')
add(C, 'faster; slower; longer (than the record)', 'más rápido; más lento; más', 'быстрее; медленнее; дольше', 'швидше; повільніше; довше', [],
    '"1.25 segundos más rápido". By how much, ru and uk take на and the accusative: на 1 секунду, на 2 секунды, на 5 секунд; на 1 секунду, на 2 секунди, на 5 секунд. With hundredths: на 1.25 секунды, на 1.25 секунди.')
add(C, 'fell short (of the record)', 'menos', 'не хватило', 'не вистачило', [],
    '"22 seconds short": "22 segundos menos", "не хватило 22 секунд", "не вистачило 22 секунд". ru and uk take the genitive: не хватило 1 секунды, 2 секунд, 21 секунды; не вистачило 1 секунди, 2 секунд, 22 секунд.')
add(C, 'a fraction of a second (under 1 second)', 'menos de 1 segundo', 'доля секунды', 'частка секунди', [],
    '"Under 1 second faster": "menos de 1 segundo más rápido", "на долю секунды быстрее", "на частку секунди швидше". Short: "faltó menos de 1 segundo", "не хватило доли секунды", "не вистачило частки секунди". Never uk доля, which means fate.')
add(C, 'let go (of a button)', 'suelta', 'отпусти; отпустишь', 'відпусти; відпустиш', [],
    '"Let go to stop": "Suelta para detener", "Отпустишь — и стоп", "Стоп, коли відпустиш". Speaks to the one holding it (tú, ты, ти).')
add(C, 'record; best time', 'récord; mejor tiempo', 'рекорд; лучшее время', 'рекорд; найкращий час', [],
    '"New record": "¡Nuevo récord!", "Новый рекорд!", "Новий рекорд!". uk "найкращий", not "лучший".')
add(C, 'total (time)', 'total', 'всего', 'усього', ['ADM3-ES p3'],
    'Stopwatch "Total" beside a lap time. Dice total is "Suma"/"Сумма"/"Сума" (see Games).')
add(C, 'holiday (no school)', 'día festivo (no hay clases)', 'праздник (занятий нет)', 'свято (занять немає)', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'],
    'Calendar legends: "Día Festivo (No hay Clases)", "праздничный день (Школы нет)", "Свято (занять немає)". The board says ru "Занятий нет", as the localization guide asks, not the legend\'s "Школы нет". Write Spanish in sentence case, not the calendar\'s Title Case.')
add(C, 'first day of school', 'primer día de clases', 'первый день занятий', 'перший день навчання', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'], '')
add(C, 'break (days off)', 'vacaciones', 'каникулы', 'канікули', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p1'],
    '"Winter break": "Vacaciones de invierno", "Зимние каникулы", "Зимові канікули". ru/uk are plural only (CAL-RU p1 "осенний каникул" is a grammar error).')
add(C, 'school year', 'año escolar', 'учебный год', 'навчальний рік', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], '')

C = 'Weekdays'
WD = [
 ('Sunday', 'domingo (dom)', 'воскресенье (Вс)', 'неділя (Нд)', [], 'Not on the district calendar (school days only). US and Mexican calendars start on Sunday; Russian and Ukrainian ones start on Monday.'),
 ('Monday', 'lunes (lun)', 'понедельник (Пн)', 'понеділок (Пн)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], 'Weekdays are lowercase mid-sentence in all three. The ru/uk calendars use made-up headers ("ПО В С Ч ПЯ", "ПО В С Ч П\'"); use the standard two-letter forms shown.'),
 ('Tuesday', 'martes (mar)', 'вторник (Вт)', 'вівторок (Вт)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], ''),
 ('Wednesday', 'miércoles (mié)', 'среда (Ср)', 'середа (Ср)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], ''),
 ('Thursday', 'jueves (jue)', 'четверг (Чт)', 'четвер (Чт)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], ''),
 ('Friday', 'viernes (vie)', 'пятница (Пт)', 'п’ятниця (Пт)', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], 'uk apostrophe is ’ (U+2019), as CAL-UK p2 "п’ятниця".'),
 ('Saturday', 'sábado (sáb)', 'суббота (Сб)', 'субота (Сб)', [], 'uk "субота" has one б.'),
]
for en, es, ru, uk, s, n in WD: add(C, en, es, ru, uk, s, n)
add(C, 'on (a weekday); through (a weekday)', 'el domingo; hasta el domingo', 'в воскресенье, во вторник; до воскресенья', 'у неділю; до неділі', [],
    'Weather\'s onDay.* (ru accusative, во before вторник) and throughDay.* (genitive). uk onDay rows write у (у неділю, у вівторок, у п’ятницю), which suits a sentence\'s start and a consonant before it. After a vowel, в reads better (Повня в неділю), but one row can\'t know what comes before.')

C = 'Months'
MO = [
 ('January', 'enero', 'январь', 'січень', 'января', 'січня'),
 ('February', 'febrero', 'февраль', 'лютий', 'февраля', 'лютого'),
 ('March', 'marzo', 'март', 'березень', 'марта', 'березня'),
 ('April', 'abril', 'апрель', 'квітень', 'апреля', 'квітня'),
 ('May', 'mayo', 'май', 'травень', 'мая', 'травня'),
 ('June', 'junio', 'июнь', 'червень', 'июня', 'червня'),
 ('July', 'julio', 'июль', 'липень', 'июля', 'липня'),
 ('August', 'agosto', 'август', 'серпень', 'августа', 'серпня'),
 ('September', 'septiembre', 'сентябрь', 'вересень', 'сентября', 'вересня'),
 ('October', 'octubre', 'октябрь', 'жовтень', 'октября', 'жовтня'),
 ('November', 'noviembre', 'ноябрь', 'листопад', 'ноября', 'листопада'),
 ('December', 'diciembre', 'декабрь', 'грудень', 'декабря', 'грудня'),
]
for i, (en, es, ru, uk, rug, ukg) in enumerate(MO):
    n = 'In a date: "19 de %s", "19 %s", "19 %s".' % (es, rug, ukg)
    if i == 0:
        n += ' Month names are lowercase in all three except at the start of a header. Ukrainian names share nothing with Russian. CAL-RU p2 writes "Август 19" (English order); don\'t copy it. Intl gives ru "январь 2027 г." and uk "січень 2027 р."; capitalize the first letter for a header. Calendar titles leave out "г.", "р.", and Spanish "de", like the district calendars: "Septiembre 2026", "Сентябрь 2026", "Вересень 2026".'
    add(C, en, es, ru, uk, ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'], n)

C = 'Seasons'
add(C, 'fall; autumn', 'otoño', 'осень', 'осінь', ['CAL-ES p1', 'CAL-RU p1', 'CAL-UK p1'], 'Calendars: "Vacaciones otoño", "осенний", "Осінні канікули".')
add(C, 'winter', 'invierno', 'зима', 'зима', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], '')
add(C, 'spring', 'primavera', 'весна', 'весна', ['CAL-ES p2', 'CAL-RU p2', 'CAL-UK p2'], '')
add(C, 'summer', 'verano', 'лето', 'літо', [], '')

C = 'Class activities and subjects'
add(C, 'activity', 'actividad', 'занятие', 'заняття', ['HB-ES p6', 'CAL-RU p1', 'CAL-UK p1'],
    'ru "мероприятие" means an event; a class activity is "занятие".')
add(C, 'first / then', 'Primero / Después', 'Сначала / Потом', 'Спочатку / Потім', [],
    'Standard first-then board words in each language. The widget\'s CSS makes them capitals.')
add(C, 'break (short rest)', 'descanso', 'перерыв', 'перерва', [], 'Keep apart from recess in uk (see next row).')
add(C, 'recess', 'recreo', 'перемена', 'велика перерва', ['HB-ES p40', 'NL-2024-02-RU p5', 'NL-2024-02-UK p5'],
    'HB-ES p40 "Educación Física/Recreo". HB-RU p39 drops recess. The machine newsletters say "перемен", "перерв". Russian and Ukrainian schools have no recess; "перемена" is the break between lessons. uk "велика перерва" (the long break) keeps it apart from "перерва".')
add(C, 'lunch', 'almuerzo', 'обед', 'обід', ['HB-ES p6', 'HB-RU p7', 'NL-2024-02-UK p5'],
    '"Programa de desayuno y almuerzo", "Программа завтрака и обеда". Mexican kids also say "lonche".')
add(C, 'snack', 'refrigerio', 'перекус', 'перекус', [],
    'Mexican school word "refrigerio". "Merienda" is an afternoon snack; "bocadillo" is a sandwich in Spain.')
add(C, 'reading', 'lectura', 'чтение', 'читання', ['HB-ES p3', 'HB-RU p4', 'NL-2023-12-UK p4'], '')
add(C, 'writing', 'escritura', 'письмо', 'письмо', ['ADM4-ES p14'], 'ru "письмо" also means a letter. uk "письмо" is writing, the script or the school subject. A letter is "лист".')
add(C, 'note (written)', 'nota', 'заметка', 'нотатка', [],
    'The Notes widget, as in the phone apps "Notas", "Заметки", "Нотатки". ru and uk "записка" is a note left for someone.')
add(C, 'math', 'matemáticas', 'математика', 'математика', ['HB-ES p3', 'HB-RU p4', 'NL-2024-02-UK p4'], '')
add(C, 'science', 'ciencias', 'естествознание', 'природознавство', ['NL-2024-04-ES p4', 'NL-2024-04-RU p4'],
    'NL: "Evaluación de ciencias", "естественных наук". ru "наука" alone is wrong for the school subject. For middle school "естественные науки", "природничі науки".')
add(C, 'art', 'arte', 'рисование', 'малювання', [],
    'K-5 art class is drawing class in ru/uk. Middle school: "ИЗО", "образотворче мистецтво".')
add(C, 'music', 'música', 'музыка', 'музика', ['NL-2023-12-RU p2'], '"Music class": "Clase de música", "Урок музыки", "Урок музики".')
add(C, 'PE; gym', 'educación física; gimnasio', 'физкультура; спортзал', 'фізкультура; спортзал', ['HB-ES p40', 'HB-RU p39', 'NL-2023-10-UK p6', 'NL-2023-11-ES p4', 'NL-2023-11-UK p4'],
    'Class: "educación física", "физкультура" (HB-RU p39), "фізкультура". Room: "gimnasio", "спортзал".')
add(C, 'library', 'biblioteca', 'библиотека', 'бібліотека', ['NL-2023-10-ES p6', 'NL-2023-10-RU p6', 'NL-2023-10-UK p6'], '')
add(C, 'social studies', 'estudios sociales', 'обществознание', 'суспільствознавство', [],
    'The school subject. ru "окружающий мир" is the elementary subject in Russia; a reviewer may prefer it for K-5.')
add(C, 'read aloud', 'lectura en voz alta', 'чтение вслух', 'читання вголос', [], 'The teacher reads a book to the class.')
add(C, 'small group', 'grupo pequeño', 'работа в малой группе', 'робота в малій групі', [], 'A few students work with the teacher. As a picture card, ru and uk name the work.')
add(C, 'partner work', 'trabajo en parejas', 'работа в парах', 'робота в парах', [], '')
add(C, 'center (learning station)', 'centro', 'станция', 'станція', [], 'A station students move through in turn. ru and uk "станция", "станція", as in station rotation.')
add(C, 'morning meeting', 'reunión de la mañana', 'утренний круг', 'ранкова зустріч', [], 'uk "Ранкова зустріч" is the New Ukrainian School’s own name for it.')
add(C, 'nurse; nurse’s office', 'enfermería', 'медпункт', 'медпункт', [], 'A picture card names the place: "Enfermería", "Медпункт". The person: "enfermera", "медсестра", "медсестра".')
add(C, 'clean up', 'Recoger', 'Уборка', 'Прибирання', [], 'Mexican teachers: "¡A recoger!". "Limpiar" means to wipe clean.')
add(C, 'line up', 'Hacer fila', 'Построиться', 'Шикуватися', [], 'Mexican classrooms say "Formarse" ("¡Fórmense!"); "hacer fila" is understood everywhere.')
add(C, 'quiet', 'silencio', 'тишина', 'тиша', [],
    '"Quiet corner": "Rincón tranquilo", "Тихий уголок", "Тихий куточок". "Calm corner": "Rincón de la calma", "Уголок спокойствия", "Куточок спокою". Sending a student there: "Ve al rincón de la calma", "Сходи в уголок спокойствия", "Сходи в куточок спокою". Not ru "Иди в уголок…", which echoes the punishment "Иди в угол!".')
add(C, 'listen', 'escuchar', 'слушать', 'слухати', [], 'uk "слухати", not "слушати".')
add(C, 'wash hands', 'Lavarse las manos', 'Помыть руки', 'Помити руки', [], '')
add(C, 'bathroom', 'baño', 'туалет', 'туалет', [], 'Mexico "baño"; "sanitario" is formal signage.')
add(C, 'computer', 'computadora', 'компьютер', 'комп’ютер', ['HB-ES p28', 'HB-RU p28', 'NL-2023-11-UK p6'],
    'Mexico/US "computadora" (Spain "ordenador"). Keep "Chromebook" and "iPad" in Latin letters, as the district does (NL-2023-11-UK p6).')
add(C, 'cell phone', 'celular', 'мобильный телефон', 'мобільний телефон', ['HB-ES p30', 'HB-RU p30', 'COBB-ES p2'],
    'HB-ES p30 used Spain\'s "teléfonos móviles"; Mexican/US Spanish says "celular" (COBB-ES p2).')
add(C, 'language', 'idioma', 'язык', 'мова', [], 'uk "мова", never "язик" (that is the tongue). Menu names stay English (Tyler).')

C = 'Picture cards'
add(C, 'card (picture card)', 'tarjeta', 'карточка', 'картка', [],
    'First/Then Board\'s picture cards. Not es "carta", nor ru "карта", a map or a playing card.')
add(C, 'theme (colors)', 'tema', 'тема', 'тема', [], 'A widget\'s set of colors. es masculine: "Clásico".')
add(C, 'mark done (a card or a task)', 'marcar como listo', 'отметить, что готово', 'позначити як готове', [],
    'First/Then Board marks a card with a tap and shows no words for it. ru not "как готовое", which reads as ready-made.')
add(C, 'swap (trade places)', 'intercambiar', 'поменять местами', 'поміняти місцями', [],
    'ru and uk need "местами", "місцями": without it, "поменять X и Y" reads as replace them.')
add(C, 'routine (card group)', 'Rutina', 'Режим', 'Режим дня', [], 'uk "Режим" alone reads as a mode or a setting.')
add(C, 'reward', 'premio', 'награда', 'нагорода', [], 'First/Then Board\'s card group.')
add(C, 'circle time', 'hora del círculo', 'общий круг', 'спільне коло', [],
    'The class sits in a circle on the rug. US bilingual classrooms say "la hora del círculo".')
add(C, 'speech therapy (schedule card)', 'terapia del habla', 'логопед', 'логопед', [],
    'ru and uk schedule cards name the specialist, as their schools do.')
add(C, 'playground', 'los juegos', 'площадка', 'майданчик', [],
    '"Playground / swings": "Juegos / columpios", "Площадка / качели", "Майданчик / гойдалки".')
add(C, 'headphones', 'audífonos', 'наушники', 'навушники', [], 'Mexico and the US. Spain says "auriculares".')
add(C, 'blanket', 'cobija', 'одеяло', 'ковдра', [],
    'Mexico (Spain "manta"). "Heavy blanket": "Cobija con peso", "Утяжелённое одеяло", "Обтяжена ковдра".')
add(C, 'lunch box', 'lonchera', 'ланч-бокс', 'ланчбокс', [], 'Mexican "lonchera".')
add(C, 'juice box', 'cajita de jugo', 'сок в коробочке', 'сік у коробочці', [], '')
add(C, 'sticker', 'estampa', 'наклейка', 'наліпка', [], 'Mexico says "estampa". "Calcomanía" is a decal.')
add(C, 'high five', 'Chocar los cinco', 'Дай пять', 'Дай п’ять', [], 'Fixed phrases.')
add(C, 'building blocks', 'bloques para armar', 'конструктор', 'конструктор', [], 'Not "кубики", the Dice word.')

C = 'Feelings (Zones of Regulation)'
add(C, 'Zones of Regulation', 'Zonas de Regulación', 'Зоны регуляции', 'Зони регуляції', ['COBB-ES p2'],
    'Zone names: "Zona azul/verde/amarilla/roja"; "Синяя/Зелёная/Жёлтая/Красная зона"; "Синя/Зелена/Жовта/Червона зона". Feelings below follow widgets/zones-check-in/words.js.')
FE = [
 ('sad', 'Triste', 'Грусть', 'Сум', ['BMC-ES p1'], 'Adjectives if wanted: ru грустный/грустная, uk сумний/сумна.'),
 ('tired', 'Con sueño', 'Усталость', 'Втома', [], 'BMC-ES p1 says "Cansado".'),
 ('sick', 'Me siento mal', 'Болею', 'Хворію', [], 'First-person verbs are gender-free. BMC-ES p1 says "Enfermo".'),
 ('slow', 'Sin energía', 'Вялость', 'Млявість', [], 'The turtle chip.'),
 ('ready to learn', 'Ganas de aprender', 'Готовность учиться', 'Готовність учитися', [], 'BMC-ES p1 says "Listo para aprender".'),
 ('calm', 'En calma', 'Спокойствие', 'Спокій', [], 'BMC-ES p1 says "Tranquilo".'),
 ('happy', 'Feliz', 'Радость', 'Радість', [], 'BMC-ES p1 also lists "Contento".'),
 ('elevated', 'Mucha energía', 'Много энергии', 'Багато енергії', [], 'Avoid es "excitado", ru "возбуждение", uk "збудження": all carry a sexual sense.'),
 ('silly', 'Ganas de jugar', 'Дурачусь', 'Пустую', [], 'Boston Medical Center\'s BMC-ES p1 says "Tonto", which means dumb. Elsewhere use "juguetón". Not ru "Балуюсь", which reads as misbehaving. Nouns if wanted: "Озорство", "Пустощі".'),
 ('frustrated', 'Frustración', 'Досада', 'Досада', [], 'BMC-ES p1 says "Frustrado". ru/uk "фрустрация/фрустрація" is clinical.'),
 ('angry', 'Enojo', 'Злость', 'Злість', [], 'BMC-ES p1 says "Enojado". Mexico "enojo" (Spain "enfado").'),
 ('intense', 'Tensión', 'Напряжение', 'Напруга', [], 'es "intenso" describes a personality, not a feeling.'),
 ('overwhelmed', 'Es demasiado', 'Перегрузка', 'Перевантаження', [], 'A child\'s own words. BMC-ES p1 says "Abrumado" and "Agobiado".'),
 ('worried', 'Preocupación', 'Тревога', 'Хвилювання', ['BMC-ES p1'], 'BMC-ES p1 says "Preocupado". Not uk "Тривога", the air-raid alert word, as the localization guide asks.'),
 ('excited', 'Con mucha emoción', 'Восторг', 'Захват', [], 'Never es "excitado". "Emocionado" has a gender, and the localization guide offers this phrase. BMC-ES p1 has "Entusiasmado".'),
]
for i, (en, es, ru, uk, s, n) in enumerate(FE):
    if i == 0:
        n = ('Pattern: words with no gender, since a student picks one for themselves and the board cannot know who. Spanish uses nouns and short phrases, not the masculine adjectives of Mexican classroom posters; ru/uk use nouns, as Russian and Ukrainian emotion cards do. ' + n)
    add(C, en, es, ru, uk, s, n)
add(C, 'Drink water (an idea line)', 'Toma agua', 'Попей воды', 'Попий води', [],
    'Sample of the "you" form for one student: tú (es), ты (ru), ти (uk). Mexico "tomar agua" (Spain "beber").')
add(C, 'Take 3 deep breaths', 'Respira hondo 3 veces', 'Сделай 3 глубоких вдоха', 'Зроби 3 глибокі вдихи', [],
    'Numbers change the case: ru "3 глубоких вдоха", uk "3 глибокі вдихи".')
add(C, 'Talk to your teacher', 'Habla con tu maestro', 'Поговори с учителем', 'Поговори з учителем', [], 'es uses the masculine as the generic. The board can\'t know the teacher is a woman ("tu maestra").')
add(C, 'stress ball; fidget', 'pelota antiestrés', 'мячик-антистресс', 'м’ячик-антистрес', ['COBB-ES p4'], '"Use a fidget": "Usa un juguete antiestrés", "Возьми антистресс", "Візьми антистрес".')
add(C, 'check in (Zones)', 'registrarse', 'отметиться', 'відмітитися', [],
    'A student taps a card: "Toca tu zona para registrarte", "5 se registraron", "Toda la clase se registró". To the student who tapped, "Te registraste". ru and uk count with a colon, so the verb needs no gender: "Отметились: 5", "Відмітилися: 5". To the student, "Отмечено", "Відмічено". uk "відмітитися" in its "make a mark" sense. Not "позначитися", which means to affect.')
add(C, 'class size', 'Tamaño de la clase', 'Учеников в классе', 'Учнів у класі', [], 'The number of students in the class.')
add(C, 'counts (a tally)', 'Conteos', 'Подсчёт', 'Підрахунок', [],
    'Zones Check-In\'s Counts view. "Counts cleared": "Conteos borrados", "Подсчёт сброшен", "Підрахунок скинуто".')
add(C, 'breathe in / hold / breathe out', 'Inhala / Aguanta / Exhala', 'Вдох / Задержка / Выдох', 'Вдих / Затримка / Видих', [],
    'Box breathing, 4 seconds each. "In for 4": "Inhala 4 segundos", "Вдох на 4", "Вдих на 4". Spanish names the seconds once, so 4 isn\'t heard as 4 times.')
add(C, 'belly', 'panza', 'живот', 'живіт', [],
    'Mexican children say "panza". "Belly breaths": "Respira con la panza", "Дыхание животом", "Дихання животом".')
add(C, 'push-ups', 'lagartijas', 'отжимания', 'віджимання', [],
    'Mexico "lagartijas" (Spain "flexiones"). "Wall push-ups": "Lagartijas en la pared", "Отжимания от стены", "Віджимання від стіни". "Push against the wall 5 times": "Empuja la pared 5 veces", "Отожмись от стены 5 раз", "Віджмися від стіни 5 разів".')
add(C, 'take space', 'Aléjate un momento', 'Отойди в сторонку', 'Відійди вбік', [],
    'Step away for a while. Gender-free: not ru "Побудь один" or "Побудь одна".')
add(C, 'cool down (cool the body)', 'Refréscate', 'Освежись', 'Освіжися', [],
    'Hold something cold, or wash in cool water. Not ru "Остынь" or uk "Охолонь", which scold an angry child.')

C = 'Weather'
add(C, 'weather', 'clima; tiempo', 'погода', 'погода', ['HB-ES p49', 'NL-2024-01-ES p2', 'HB-RU p48', 'NL-2024-01-UK p2'],
    'Mexico/US say "el clima" for weather ("inclemencias del clima"); Spain says "el tiempo".')
WE = [
 ('sunny', 'Soleado', 'Солнечно', 'Сонячно', [], ''),
 ('clear (night)', 'Despejado', 'Ясно', 'Ясно', [], ''),
 ('mostly sunny', 'Mayormente soleado', 'Преимущественно солнечно', 'Переважно сонячно', [], 'uk "переважно", never "преимущественно".'),
 ('mostly clear', 'Mayormente despejado', 'Преимущественно ясно', 'Переважно ясно', [], ''),
 ('partly cloudy', 'Parcialmente nublado', 'Переменная облачность', 'Мінлива хмарність', [], ''),
 ('cloudy', 'Nublado', 'Облачно', 'Хмарно', [], 'uk "хмарно", not "облачно".'),
 ('fog', 'Niebla', 'Туман', 'Туман', [], ''),
 ('drizzle', 'Llovizna', 'Морось', 'Мряка', [], 'uk "мряка", not "морось".'),
 ('rain', 'Lluvia', 'Дождь', 'Дощ', [], ''),
 ('snow', 'Nieve', 'Снег', 'Сніг', ['CAL-ES p1', 'NL-2024-01-UK p5'], 'CAL-ES p1 "días de emergencia/nieve"; NL "снігові/надзвичайні дні".'),
 ('thunderstorms', 'Tormentas eléctricas', 'Гроза', 'Гроза', [], 'es "tormenta" alone is any storm. Simple words: uk "грозово" ("Спекотно й грозово."); ru keeps "гроза".'),
 ('wind', 'Viento', 'Ветер', 'Вітер', [], ''),
 ('temperature', 'Temperatura', 'Температура', 'Температура', ['HB-RU p35'], ''),
 ('feels like', 'Sensación térmica', 'Ощущается как', 'Відчувається як', [], ''),
 ('high / low', 'Máxima / Mínima', 'Макс. / Мин.', 'Макс. / Мін.', [], 'uk "Мін." with і. The short forms: "Máx." and "Mín.", "Макс." and "Мин.", "Макс." and "Мін.".'),
 ('sunrise', 'Salida del sol', 'Восход', 'Схід сонця', [], 'hour.sunrise is the short form for the row of hours.'),
 ('sunset', 'Puesta del sol', 'Закат', 'Захід сонця', [], 'uk "захід", not "закат".'),
]
for i, (en, es, ru, uk, s, n) in enumerate(WE):
    if i == 0: n = 'Condition words are Weather\'s sky.* rows. ' + n
    add(C, en, es, ru, uk, s, n)
add(C, 'air quality', 'Calidad del aire', 'Качество воздуха', 'Якість повітря', ['AIRNOW-ES'],
    'AQI levels below agree with the noun: ru neuter (качество), uk feminine (якість). Weather\'s aq.* rows.')
AQ = [
 ('Good', 'Bueno', 'Хорошее', 'Добра'),
 ('Moderate', 'Moderado', 'Умеренное', 'Помірна'),
 ('Unhealthy for sensitive groups', 'Insalubre para grupos sensibles', 'Вредное для чувствительных групп', 'Шкідлива для чутливих груп'),
 ('Unhealthy', 'Insalubre', 'Вредное', 'Шкідлива'),
 ('Very unhealthy', 'Muy insalubre', 'Очень вредное', 'Дуже шкідлива'),
 ('Hazardous', 'Peligroso', 'Опасное', 'Небезпечна'),
]
for i, (en, es, ru, uk) in enumerate(AQ):
    add(C, 'air quality: ' + en, es, ru, uk, ['AIRNOW-ES'],
        'Spanish is EPA\'s own wording (its page prints "Insalubres" for red; singular is correct).' if i == 0 else '')
CL = [
 ('coat', 'Abrigo', 'Зимняя куртка', 'Зимова куртка', 'ru/uk "пальто" is a dress coat; kids wear a winter jacket. A lone "Put on coat" card says "Ponerse la chamarra", "Надеть куртку", "Одягнути куртку". Use "abrigo" only where coat and jacket both appear, as in Weather.'),
 ('jacket', 'Chamarra', 'Куртка', 'Куртка', 'Mexico "chamarra" (Spain "chaqueta").'),
 ('rain jacket', 'Impermeable', 'Дождевик', 'Дощовик', ''),
 ('hat (winter)', 'Gorro', 'Шапка', 'Шапка', 'es "sombrero" is a brimmed hat; "gorra" is a cap.'),
 ('gloves', 'Guantes', 'Перчатки', 'Рукавички', 'uk "рукавички", not "перчатки". Mittens: "guantes" for children ("manoplas" leans Spain), "варежки", "рукавиці".'),
 ('scarf', 'Bufanda', 'Шарф', 'Шарф', ''),
 ('boots', 'Botas', 'Сапоги', 'Чоботи', 'uk "чоботи", not "сапоги".'),
 ('T-shirt', 'Playera', 'Футболка', 'Футболка', 'Mexico "playera" (Spain "camiseta").'),
 ('shorts', 'Shorts', 'Шорты', 'Шорти', 'Mexico says "shorts".'),
]
for i, (en, es, ru, uk, n) in enumerate(CL):
    if i == 0: n = 'What to wear: Weather\'s clothes.* rows. ' + n
    add(C, en, es, ru, uk, [], n)
add(C, 'Dress for … weather (tier words)', 'helado, muy frío, frío, fresco, templado, caluroso',
    'очень холодно, холодно, прохладно, свежо, тепло, жарко', 'дуже холодно, холодно, прохолодно, свіжо, тепло, спекотно', [],
    'Tiers very cold, cold, chilly, cool, mild, warm: Weather\'s advice.* and simple.* rows. Each sentence is whole, to one student: "Vístete para un día frío.", "Одевайся по погоде: прохладно.", "Одягайся як на прохолодну погоду." Simple words\' es very cold is "muy, muy frío".')
add(C, 'forecast', 'pronóstico', 'прогноз', 'прогноз', [],
    '"Hourly forecast": "Pronóstico por hora", "Почасовой прогноз", "Погодинний прогноз". "7-day forecast": "Pronóstico de 7 días", "Прогноз на 7 дней", "Прогноз на 7 днів". Mexico "pronóstico", not "previsión".')
add(C, 'What to wear', 'Qué ponerse', 'Что надеть', 'Що вдягнути', [],
    'Weather\'s card. The advice is one whole sentence per tier, to one student: "Vístete para un día frío.", "Одевайся по погоде: прохладно.", "Одягайся як на прохолодну погоду." ru puts the tier word after "Одевайся по погоде:", because an adjective inside the idiom ("по прохладной погоде") reads as a copy of English.')
add(C, 'moon; moon phases', 'Luna; Luna nueva, Luna creciente, Cuarto creciente, Gibosa creciente, Luna llena, Gibosa menguante, Cuarto menguante, Luna menguante',
    'Луна; Новолуние, Растущий серп, Первая четверть, Растущая луна, Полнолуние, Убывающая луна, Последняя четверть, Убывающий серп',
    'Місяць; Молодик, Молодий місяць, Перша чверть, Місяць, що росте, Повня, Спадний місяць, Остання чверть, Старий місяць', [],
    'New moon to waning crescent, in order. uk "Місяць, що росте" is one name, with no -ючий word. uk "місяць" is also a month.')
add(C, 'from the north …; N … NW', 'Del norte …; N NE E SE S SO O NO', 'С севера …; С СВ В ЮВ Ю ЮЗ З СЗ', 'З півночі …; Пн ПнСх Сх ПдСх Пд ПдЗх Зх ПнЗх', [],
    'Where the wind comes from. es west is "oeste" (O). uk "зі сходу", "із заходу".')
add(C, 'gusts', 'ráfagas', 'порывы', 'пориви', [], '"Gusts 30 mph": "Ráfagas de 30 mph", "Порывы до 48 км/ч", "Пориви до 48 км/год".')
add(C, 'mph; km/h; inch; cm', 'mph; km/h; pulgada; cm', 'миль/ч; км/ч; дюйм; см', 'миль/год; км/год; дюйм; см', [],
    'With English digits: "0.4 дюйма", "5 дюймов"; uk "2 дюйми", "5 дюймів", "0.4 дюйма".')
add(C, 'daylight', 'luz del día', 'световой день', 'світловий день', [],
    '"10 h 23 min de luz del día", "Световой день 10 ч 23 мин", "Світловий день 10 год 23 хв".')
add(C, 'watches and warnings', 'vigilancias y avisos', 'предупреждения о погоде', 'попередження про погоду', [],
    'The National Weather Service\'s own alerts. Their names and texts stay in English. The NWS writes "Vigilancia de tornado" for a watch, "Aviso de tornado" for a warning, and "advertencia" for an advisory.')
add(C, 'National Weather Service', 'Servicio Nacional de Meteorología', 'Национальная метеослужба США', 'Національна метеослужба США', [],
    'The U.S. weather service, by its own Spanish name. Not "Servicio Meteorológico Nacional", which is Mexico\'s SMN (CONAGUA). "From the National Weather Service": "Según el Servicio Nacional de Meteorología", "По данным Национальной метеослужбы США", "За даними Національної метеослужби США".')
add(C, 'updated', 'actualizado', 'обновлено', 'оновлено', [],
    '"Updated 7:02 AM": "Actualizado: 7:02 a.m.", "Обновлено: 7:02 утра", "Оновлено: 7:02 ранку". With a weekday, es writes it whole: "Actualizado: viernes 7:02 a.m.".')
add(C, 'location (a town to show)', 'ubicación', 'местоположение', 'розташування', [],
    '"Search for a town": "Buscar una ciudad", "Поиск города", "Пошук міста". ru and uk take the search row\'s noun.')
add(C, 'take it easy (air quality)', 'tomarlo con calma', 'не перенапрягаться', 'не перенапружуватися', [],
    'For children: "jugar con calma", "играть спокойно", "гратися спокійно".')
add(C, 'sunrise; sunset in a narrow column', 'Amanecer; Atardecer', 'Восход; Закат', 'Схід; Захід', [],
    'Weather\'s row of hours, at most 9 letters. Elsewhere "Salida del sol" and "Puesta del sol"; uk "Схід сонця" and "Захід сонця".')
add(C, 'very cold (Simple words, K-2)', 'muy, muy frío', 'очень холодно', 'дуже холодно', [],
    'Never "helado" alone at the start of a sentence, because young readers take it as ice cream. "Vístete para un día helado." is fine.')
add(C, 'tonight', 'esta noche', 'этой ночью', 'цієї ночі', [],
    'Weather\'s summary. "Clear tonight.": "Despejado esta noche.", "Этой ночью ясно.", "Цієї ночі ясно." ru and uk put it first.')
add(C, 'until further notice', 'hasta nuevo aviso', 'до отмены', 'до скасування', [], 'A weather warning with no end time.')
add(C, 'coldest; warmest (a tag under an hour)', 'Más frío; Más cálido', 'Холоднее всего; Теплее всего', 'Найхолодніше; Найтепліше', [], 'Weather\'s What to wear.')
add(C, 'day before; day after; back to today', 'Día anterior; Día siguiente; Volver a hoy', 'Предыдущий день; Следующий день; К сегодняшнему дню', 'Попередній день; Наступний день; Назад до сьогодні', [],
    'Weather\'s On a date bar. Matches the Calendar\'s previous and next month.')
add(C, 'loading (a status)', 'Cargando…', 'Загружается…', 'Завантажується…', [],
    'No "you" and no "we", as with opening. es takes the gerund, ru and uk the reflexive verb. Weather: "Cargando el clima…", "Погода загружается…", "Погода завантажується…".')
add(C, 'at (a clock time)', 'a la 1; a las 2', 'в 2 дня', 'о 2 дня; об 11', [],
    'Weather\'s time.at. Spanish takes la for 1 and las for every other hour. uk says об only before 11 (об одинадцятій), which has its own row, time.atEleven.')

C = 'Games and traffic light'
add(C, 'die; dice', 'dado; dados', 'кубик; кубики', 'кубик; кубики', [], 'ru "игральные кости" is formal; kids say "кубик". "Number of dice": "Número de dados", "Количество кубиков", "Кількість кубиків".')
add(C, 'roll (button)', 'Lanzar', 'Бросить', 'Кинути', [], 'es "Tirar" is also common; "Lanzar" avoids the "throw away" sense. uk "Кинути", not "Бросити".')
add(C, 'rolled (what the dice or D20s show)', 'salió; salieron', 'выпало', 'випало', [],
    'Said after a roll: "Salió 4", "Salieron 3, 5. Suma: 8"; "Выпало: 3, 5. Сумма: 8"; "Випало: 3, 5. Сума: 8". es: the verb agrees with the number of dice, with no article, so it also works for a list. ru and uk: no gender, and no noun after the number.')
add(C, 'rolling (a die or D20 in the air)', 'rodando', 'катится', 'котиться', [], 'Screen reader name of a die or D20 before it lands.')
add(C, 'total (dice or D20 sum)', 'Suma; total', 'Сумма', 'Сума', ['ADM3-ES p3'], 'uk has one м. Amplify: "cantidad total".')
add(C, 'chance (the widget\'s name)', 'azar', 'жребий', 'жереб', [],
    'es "al azar" is at random. ru "бросить жребий" and uk "кинути жереб" are to cast lots. Not es "suerte", which is luck. Not ru "случай" or uk "випадок", which mean an incident.')
add(C, 'coin', 'moneda', 'монетка', 'монетка', [],
    'The word kids use: "lanzar una moneda", "подбросить монетку", "підкинути монетку". "Number of coins": "Número de monedas", "Количество монет", "Кількість монет".')
add(C, 'heads; tails', 'cara; cruz', 'орёл; решка', 'орел; решка', [],
    'Cara is Lincoln\'s face. Not Mexico\'s "águila o sol". On US coins the eagle is on tails, and the penny has none. Not "sello", which is South American. ru writes ё. uk has none. Counts read "Cara 4", "Орёл 4", "Орел 4".')
add(C, 'flip (button)', 'Lanzar', 'Подбросить', 'Підкинути', [],
    'The coin\'s button. Roll stays "Lanzar", "Бросить", "Кинути". Not "Voltear" or "Echar un volado". To one student, "Tap to flip" is "Toca para lanzar", "Нажми, чтобы подбросить", "Натисни, щоб підкинути".')
add(C, 'flipping (a coin in the air)', 'en el aire', 'в воздухе', 'у повітрі', [], 'Screen reader name of a coin before it lands. es, ru, and uk say in the air.')
add(C, 'D20', 'D20', 'D20', 'D20', [],
    'A game\'s name, kept as written. If words are needed: "dado de 20", "двадцатигранник", "двадцятигранник". Not "dado de 20 caras", which clashes with cara.')
add(C, 'shuffle', 'Mezclar', 'Перемешать', 'Перемішати', [], 'Picker "Shuffle again": "Mezclar otra vez", "Перемешать снова", "Перемішати знову".')
add(C, 'list (to pick from)', 'lista', 'список', 'список', [],
    'Picker\'s list, often a class list. "Make a list": "Hacer una lista", "Составить список", "Скласти список". "One per line": "Uno por línea", "По одному в строке", "По одному в рядку". "The list": "La lista", "Список", "Список". "To pick from" has no short noun, so es, ru, and uk say options: "Versus needs 2 to pick from": "Versus necesita 2 opciones", "Для поединка нужно 2 варианта", "Для поєдинку потрібно 2 варіанти". The widget\'s name, Picker, stays English, as every widget\'s does.')
add(C, 'bracket (tournament)', 'torneo', 'турнир', 'турнір', [],
    'Picker\'s Bracket. Kids know the tournament word, not the chart\'s ("cuadro de eliminatorias", "турнирная сетка", "турнірна сітка"). "Make a bracket": "Hacer un torneo", "Устроить турнир", "Влаштувати турнір".')
add(C, 'match (in a bracket)', 'partido', 'матч', 'матч', [],
    '"1 match left": "Queda 1 partido", "Остался 1 матч", "Залишився 1 матч". ru 1 матч, 2 матча, 5 матчей; uk 1 матч, 2 матчі, 5 матчів.')
add(C, 'spin (the wheel\'s button)', 'GIRAR', 'КРУТИ', 'КРУТИ', [],
    'In capitals, 5 letters at most. "Tap SPIN to pick": "Toca GIRAR para elegir", "Нажми КРУТИ, чтобы выбрать", "Натисни КРУТИ, щоб вибрати".')
add(C, 'picked (a result)', 'salió; salieron', 'выбрано', 'вибрано', [],
    'The raffle verb in Spanish ("Salió: Ana"), as in rolled. ru and uk use a colon and the neuter, so no gender: "Выбрано: Аня, Лео". As a heading, ru "Выбрано", uk "Вибрані". "All picked": "Ya se eligieron todos", "Все уже выбраны", "Усі вже вибрані". es avoids "salieron todos", which reads as people leaving.')
add(C, 'versus (two names face to face)', 'contra', 'поединок', 'поєдинок', [],
    '"Ava versus Leo": "Ava contra Leo", but "Поединок: Ава и Лео", "Поєдинок: Ава і Лео". "против" and "проти" take the genitive, which a typed name can\'t follow.')
add(C, 'move on (to the next round)', 'avanzar', 'проходит дальше', 'проходить далі', [],
    'Present tense with a name, so no gender: "{name} avanza", "{name} проходит дальше", "{name} проходить далі".')
add(C, 'red', 'rojo', 'красный', 'червоний', ['NL-2023-10-ES p5', 'NL-2023-10-RU p5', 'NL-2023-10-UK p5'], 'uk "червоний"; "красний" means beautiful in old Ukrainian.')
add(C, 'yellow', 'amarillo', 'жёлтый', 'жовтий', ['NL-2023-10-ES p5', 'NL-2023-10-RU p5', 'NL-2023-10-UK p5'],
    'Write ё in ru for children (HB-RU p5 writes "ребёнку"). es "amarillo", not Spain\'s "ámbar".')
add(C, 'green', 'verde', 'зелёный', 'зелений', [], '')
add(C, 'blue', 'azul', 'синий', 'синій', [], 'Zones blue is "синий/синій", not light blue "голубой/блакитний".')
add(C, 'traffic light', 'semáforo', 'светофор', 'світлофор', [], '')
add(C, 'red / yellow / green light', 'luz roja / amarilla / verde', 'красный / жёлтый / зелёный свет', 'червоне / жовте / зелене світло', [],
    'ru "свет" is masculine; uk "світло" is neuter. The Traffic Light shows no words in the window.')
add(C, 'stop / slow / go', 'Alto / Despacio / Siga', 'Стоп / Медленно / Иди', 'Стоп / Повільно / Іди', ['COBB-ES p2'],
    'Mexican stop signs say "ALTO" (COBB-ES p2 "ALTO/PARE", "LENTO"). The children\'s game is "Luz roja, luz verde". "Вперёд"/"Вперед" also work for go.')

C = 'Noise Meter'
add(C, 'goal (the loudest the room should be)', 'meta', 'цель', 'мета', [], 'The goal mark\'s name after a drag: "Meta", "Цель", "Мета". uk "мета", not "ціль", which is a target to hit.')
add(C, 'microphone', 'micrófono', 'микрофон', 'мікрофон', [], '"No microphone": "Sin micrófono", "Нет микрофона", "Немає мікрофона".')
add(C, 'level (how loud the room is)', 'nivel', 'уровень', 'рівень', [], 'The Noise Meter says levels, never zones. "Noise level": "Nivel de ruido", "Уровень шума", "Рівень шуму".')
add(C, 'just right (the room\'s level)', 'Así está bien', 'В самый раз', 'Якраз добре', [], 'The class reads it from across the room. It names the level. In es, each level starts with a different word.')
add(C, 'getting loud', 'Un poco fuerte', 'Громковато', 'Гучнувато', [], 'A gentle nudge, never a scolding. es "fuerte" is loud, as in "habla más fuerte".')
add(C, 'too loud', 'Muy fuerte', 'Слишком громко', 'Занадто гучно', [], 'Asks the class to bring it down. Never points at anyone.')
add(C, 'silent (voice level)', 'Silencio', 'Тишина', 'Тиша', [], 'Voice levels name how a class talks. They show on the goal mark.')
add(C, 'whisper (voice level)', 'Susurro', 'Шёпот', 'Шепіт', [], 'uk "Шепіт", not "Шопіт".')
add(C, 'partner voice (voice level)', 'Voz en pareja', 'Голос в паре', 'Голос у парі', [], 'Talking with one partner.')
add(C, 'group voice (voice level)', 'Voz de grupo', 'Голос в группе', 'Голос у групі', [], 'Talking in a small group.')
add(C, 'quiet check', 'prueba de silencio', 'проверка тишины', 'перевірка тиші', [], 'Five seconds of quiet that set the room\'s quiet. "Stay quiet for 5 seconds.": "Quédense en silencio 5 segundos.", "Посидите тихо 5 секунд.", "Посидьте тихо 5 секунд."')

C = 'Mini Browser'
add(C, 'website', 'sitio web', 'сайт', 'сайт', [], 'es "sitio" alone where room is short: "Dirección del sitio". uk "сайт" takes "сайту" in the genitive: "Адреса сайту".')
add(C, 'bookmark', 'marcador', 'закладка', 'закладка', [], 'A saved website, as Chrome says it. es never "favorito". "Add bookmark": "Agregar marcador", "Добавить закладку", "Додати закладку".')
add(C, 'crop (a website)', 'Recortar', 'Обрезать', 'Обрізати', [], 'Use the verb. Never uk "обрізання" or ru "обрезание". Both mean circumcision. ru "обрезка" is fine: "Отменить обрезку". uk "Undo crop" says what happens: "Показати весь сайт".')
add(C, 'zoom (a website\'s)', 'Zoom', 'Масштаб', 'Масштаб', [], 'Zoom in: "Acercar", "Увеличить", "Збільшити". Zoom out: "Alejar", "Уменьшить", "Зменшити". Reset zoom: "Restablecer zoom", "Сбросить масштаб", "Скинути масштаб".')
add(C, 'refresh (a website)', 'Recargar', 'Перезагрузить', 'Перезавантажити', [], 'It loads the website again, as Chrome says it. A district app\'s menu row is shorter in uk: "Оновити 21DocCam".')
add(C, 'tab (a browser\'s)', 'pestaña', 'вкладка', 'вкладка', [], '"Open in new tab": "Abrir en otra pestaña", "Открыть в новой вкладке", "Відкрити в новій вкладці". A district app\'s menu row is shorter: "Открыть во вкладке", "Відкрити у вкладці". Never the screen shade\'s pull tab.')

C = 'The board'
add(C, 'screen shade', 'cortina de pantalla', 'шторка экрана', 'шторка екрана', [], 'The board\'s cover, pulled down from a tab in a top corner. Board words show English for now. "Pull it down to cover the board": "Bájala para cubrir el pizarrón", "Потяните её вниз, чтобы скрыть доску", "Потягніть її вниз, щоб сховати дошку".')

C = 'Pictures and files'
add(C, 'show (button or heading)', 'Mostrar', 'Показать', 'Показати', [],
    'A heading that names what to do reads like a button. The Player\'s link box has the button "Show": "Mostrar", "Показать", "Показати". es takes the infinitive, like its other buttons. Keep it for the empty windows in later phases. Clock\'s Read the clock: "Mostrar la hora", "Показать время", "Показати час".')
add(C, 'picture', 'imagen', 'картинка', 'картинка', [],
    'The same three words for "image", as in the Symbol Picker. The everyday word a child reads aloud, as in picture-in-picture: "Imagen dentro de imagen", "Картинка в картинке", "Картинка в картинці". ru "изображение" and uk "зображення" are correct but formal. A pasted picture\'s screen reader name: "Imagen", "Картинка", "Картинка". "That picture is too large": "Esa imagen es demasiado grande", "Эта картинка слишком большая", "Ця картинка завелика".')
add(C, 'photo', 'foto', 'фото', 'фото', [],
    'es "foto" is feminine: "una foto HEIC… guárdala". ru and uk "фото" is neuter and never declines: "фото HEIC… сохраните его", "фото HEIC… збережіть його".')
add(C, 'file', 'archivo', 'файл', 'файл', [],
    'es "archivo", not Spain\'s "fichero". "That file is over 25 MB": "Ese archivo pesa más de 25 MB", "Этот файл больше 25 МБ", "Цей файл більший за 25 МБ". "Choose a smaller one": "Elige uno más pequeño", "Выберите поменьше", "Виберіть менший".')
add(C, 'open (button); opening', 'Abrir…; Abriendo…', 'Открыть…; Открывается…', 'Відкрити…; Відкривається…', [],
    'Keep the "…" when a file chooser opens. The status while a file opens has no "you": es the gerund, ru and uk the reflexive verb.')
add(C, 'paste (button)', 'Pegar', 'Вставить', 'Вставити', [],
    'To the teacher: "Pega un enlace", "Вставьте ссылку", "Вставте посилання". Copy: "Copiar", "Скопировать", "Скопіювати"; "Copy one first": "Primero copia una", "Сначала скопируйте картинку", "Спочатку скопіюйте її". uk names the action "вставлення": "Вставлення заблоковано", "для вставлення". uk "вставка" means a piece put in. ru says "Вставка заблокирована".')
add(C, 'clipboard', 'portapapeles', 'буфер обмена', 'буфер обміну', [],
    'Chrome\'s own names for the site permission: "Permite que 21Board use el portapapeles", "Разрешите 21Board доступ к буферу обмена", "Дозвольте 21Board доступ до буфера обміну".')
add(C, 'choose (a file)', 'Elegir; Elige', 'Выбрать; Выберите', 'Вибрати; Виберіть', [],
    'To the teacher: "Elige…", "Выберите…", "Виберіть…". uk "Оберіть" is also right, but every widget uses "Виберіть".')
add(C, 'try another', 'Prueba con otra; Prueba con otro', 'Попробуйте другую; Попробуйте другой', 'Спробуйте іншу; Спробуйте інший', [],
    'Agrees with the noun it stands for: "No se pudo abrir esa imagen. Prueba con otra.", "Не удалось открыть эту картинку. Попробуйте другую.", "Не вдалося відкрити цю картинку. Спробуйте іншу."')
add(C, 'MB (megabytes)', 'MB', 'МБ', 'МБ', [],
    'Cyrillic in ru and uk, with English digits: "25 МБ". es says what a file weighs: "pesa más de 5 MB". ru compares with the genitive: "больше 5 МБ". uk compares with "за": "більший за 5 МБ".')
add(C, 'can’t; couldn’t (a message)', 'No se puede; No se pudo', 'Не удаётся; Не удалось', 'Не вдається; Не вдалося', [],
    'How an error message opens, as Chrome and the OS say it: "No se puede mostrar ese archivo", "Не удаётся показать этот файл", "Не вдається показати цей файл"; "No se pudo abrir esa imagen", "Не удалось открыть эту картинку", "Не вдалося відкрити цю картинку". ru "Не получается" and "Не получилось" are spoken. Weather uses it too.')
add(C, 'video', 'video', 'видео', 'відео', ['NL-2023-10-ES p4', 'NL-2023-10-RU p4', 'NL-2023-10-UK p4'],
    'Mexico and the US write "video" with no accent. Spain writes "vídeo". The district writes "video" far more often. ru and uk never decline it: "это видео", "одне відео". "The video comes back when you’re online": "El video regresa cuando haya internet", "Видео вернётся, когда появится интернет", "Відео повернеться, коли з’явиться інтернет".')
add(C, 'link', 'enlace', 'ссылка', 'посилання', ['NL-2023-10-ES p6', 'NL-2023-10-RU p6', 'NL-2023-10-UK p6'],
    'District: "haga clic en los enlaces", "нажмите на ссылку", "натисніть на посилання". Write "enlace", not "liga", which Mexicans say aloud, or Google\'s "vínculo". To the teacher: "Copia un enlace de video", "Скопируйте ссылку на видео", "Скопіюйте посилання на відео". The Player\'s button "Paste link": "Pegar enlace", "Вставить ссылку", "Вставити посилання". A link from a site: "ссылка с YouTube", "посилання з YouTube". uk "посилання" is neuter: "Це не посилання на відео", "одне посилання". Brands never decline.')
add(C, 'offline; no Internet', 'No hay internet', 'Нет интернета', 'Немає інтернету', ['HB-ES p7', 'HB-RU p4'],
    'Said with no "you", so it fits one student, the class, or the teacher. "…when you’re online": "cuando haya internet", "когда появится интернет", "коли з’явиться інтернет". Lowercase "internet" in all three, as HB-ES p7 "del internet" and HB-RU p4. Weather uses it too.')
add(C, 'folder', 'carpeta', 'папка', 'папка', ['HB-RU p34'],
    'A Google Drive folder. "That’s a folder. Copy a link to one file.": "Es una carpeta. Copia el enlace de un solo archivo.", "Это папка. Скопируйте ссылку на один файл.", "Це папка. Скопіюйте посилання на один файл."')
add(C, 'document; spreadsheet; presentation', 'documento; hoja de cálculo; presentación', 'документ; таблица; презентация', 'документ; таблиця; презентація', ['HB-ES p10', 'NL-2023-10-RU p7', 'NL-2023-10-UK p7'],
    'Google\'s own names for Docs, Sheets, and Slides in each language: Documentos, Hojas de cálculo, Presentaciones; Документы, Таблицы, Презентации; Документи, Таблиці, Презентації.')
add(C, 'slides', 'diapositivas', 'слайды', 'слайди', [],
    'A Google Slides presentation in a short label, such as "The slides come back…" and "Remove slides". The Player keeps Google\'s English names, Google Slides and Google Drive, in every language. The presentation row has the names in Google\'s own menus.')
add(C, 'list of videos; playlist', 'lista de videos', 'список видео', 'список відео', [],
    'A YouTube playlist or channel, a Vimeo showcase. Plain words, not "lista de reproducción" or "плейлист".')
add(C, 'video player', 'reproductor de video', 'видеоплеер', 'відеоплеєр', [],
    'A screen reader name. ru and uk write it as one word, uk with є. The brand comes after it and never declines: "Reproductor de video de YouTube", "Видеоплеер YouTube", "Відеоплеєр YouTube".')
add(C, 'captions (on a video)', 'subtítulos', 'субтитры', 'субтитри', [],
    'The words a video says, shown on it. Plural in all three, as YouTube and Chrome have it. "Show captions": "Mostrar subtítulos", "Показывать субтитры", "Показувати субтитри". A row with a check takes the ongoing verb in ru and uk, as "Show seconds" does.')
add(C, 'PDF', 'PDF', 'PDF', 'PDF', [],
    'A kind of file: keep the Latin letters in every language. es "el PDF", ru and uk "этот PDF", "цей PDF", each masculine, as "archivo", "файл", "файл". The plural stays "PDF" in es, ru, and uk, so the icon "PDFs" is "PDF": "Couldn’t open that PDF. Try another one.": "No se pudo abrir ese PDF. Prueba con otro.", "Не удалось открыть этот PDF. Попробуйте другой.", "Не вдалося відкрити цей PDF. Спробуйте інший."')
add(C, 'page (of a PDF)', 'página', 'страница', 'сторінка', [],
    'The count under a PDF follows the Calculator\'s step row, without the word: "3 of 12": "3 de 12", "3 из 12", "3 з 12". A screen reader hears "Page 3 of 12": "Página 3 de 12", "Страница 3 из 12", "Сторінка 3 з 12". uk "сторінка", never "страница".')
add(C, 'previous page; next page', 'Página anterior; Página siguiente', 'Предыдущая страница; Следующая страница', 'Попередня сторінка; Наступна сторінка', [],
    'The screen reader names of ‹ and › under a PDF. As "Previous month" and "Next month".')
add(C, 'password', 'contraseña', 'пароль', 'пароль', [],
    'es "contraseña", not "clave". "That PDF needs a password. Save a copy without one.": "Ese PDF necesita contraseña. Guarda una copia sin contraseña.", "Этот PDF защищён паролем. Сохраните копию без пароля.", "Цей PDF захищено паролем. Збережіть копію без пароля."')
add(C, 'short link', 'enlace corto', 'короткая ссылка', 'коротке посилання', [],
    'A link such as forms.gle that hides the real address. uk "посилання" is neuter: "Це коротке посилання. Відкрийте його".')
add(C, 'Google file', 'archivo de Google', 'файл Google', 'файл Google', [],
    'A Doc, Sheet, Slides, Drawing, or Form. Google\'s name never declines and comes after the noun in ru and uk: "файл Google", "этот файл Google". The brand names Docs, Sheets, Slides, Drawings, and Forms stay English. Google\'s own buttons keep the names in each language\'s Google: Send is "Enviar", "Отправить", "Надіслати". Share is "Compartir", "Настройки доступа", "Надати доступ".')

C = 'Calculator and math'
add(C, 'plus; add', 'más; sumar', 'плюс; сложить', 'плюс; додати', ['ADM3-ES p19'],
    'Spoken operators: the Calculator\'s say.* rows. Read "3 + 4" as "3 más 4", "3 плюс 4", "3 плюс 4". Amplify: "la suma, la resta y la multiplicación".')
add(C, 'minus; subtract', 'menos; restar', 'минус; вычесть', 'мінус; відняти', ['ADM3-ES p19', 'ADM4-ES p22'], '')
add(C, 'times; multiply', 'por; multiplicar', 'умножить на; умножить', 'помножити на; помножити', ['ADM3-ES p1'], '"3 × 4": "3 por 4", "3 умножить на 4", "3 помножити на 4".')
add(C, 'divided by; divide', 'entre; dividir', 'разделить на; разделить', 'поділити на; поділити', ['ADM3-ES p1'],
    '"12 ÷ 3": "12 entre 3" (Mexican school usage), "12 разделить на 3", "12 поділити на 3". Keep ÷ and × on screen; ru/uk schools use ":" and "·", but Tyler wants English math rules.')
add(C, 'equals', 'es igual a', 'равно', 'дорівнює', [], '"3 + 4 = 7": "3 más 4 es igual a 7", "3 плюс 4 равно 7", "3 плюс 4 дорівнює 7". uk never "рівно".')
add(C, 'remainder', 'residuo', 'остаток', 'остача', [],
    'Mexico\'s textbooks say "residuo"; ADM3-ES uses "resto" only as "the rest" (p18). Russian/Ukrainian school notation is "3 (ост. 2)"; "3 R 2" stays on screen (Tyler). Read aloud: "3, residuo 2", "3, остаток 2", "3, остача 2" (say.remainder). uk "остача", never "остаток".')
add(C, 'quotient', 'cociente', 'частное', 'частка', ['ADM3-ES p4'], '')
add(C, 'answer', 'respuesta', 'ответ', 'відповідь', ['ADM3-ES p4'], 'uk "відповідь", never "ответ".')
add(C, 'fraction', 'fracción', 'дробь', 'дріб', ['ADM4-ES p3'], '"Show as a fraction" is the ⇄ button: "Mostrar como fracción", "Показать дробью", "Показати дробом". Read aloud: "3 sobre 4", "3 дробь 4", "3 дріб 4" (say.over).')
add(C, 'mixed number', 'número mixto', 'смешанное число', 'мішане число', ['ADM4-ES p3'],
    'Read aloud: "3 y 1 sobre 2"; "1 целая и 1 дробь 2", "3 целых и 1 дробь 2"; "1 ціла й 1 дріб 2", "3 цілих і 1 дріб 2" (say.mixed). In uk, й follows ціла (a vowel) and і follows цілих.')
add(C, 'decimal', 'decimal; número decimal', 'десятичная дробь', 'десятковий дріб', ['ADM4-ES p3'],
    'The board writes "3.5" in every language (Tyler). Mexico already uses the point; ru/uk schools write "3,5". Read aloud "3.5": es "3 punto 5"; ru/uk have no "point" reading (school form "три целых пять десятых"). The Calculator reads the point too, as it shows it. Its key is key.pt.')
add(C, 'tenths', 'décimas', 'десятые', 'десяті', ['ADM4-ES p3'], '')
add(C, 'percent', 'por ciento; porcentaje', 'процент', 'відсоток', [],
    'ru 1 процент, 2 процента, 5 процентов; uk 1 відсоток, 2 відсотки, 5 відсотків. uk never "процент".')
add(C, 'square root', 'raíz cuadrada', 'квадратный корень', 'квадратний корінь', [],
    '"√9" read aloud (say.sqrt): "la raíz cuadrada de 9", "квадратный корень из 9", "квадратний корінь з 9".')
add(C, 'pi', 'pi', 'пи', 'пі', [], 'The π sign stays.')
add(C, 'negative', 'menos; negativo', 'минус', 'мінус', [], 'say.negative reads "negative 5". Read as "menos 5", "минус 5", "мінус 5". The adjective: "negativo", "отрицательное", "від’ємне". es "menos" also reads − between numbers: "2 menos menos 3".')
add(C, 'equation', 'ecuación', 'уравнение', 'рівняння', ['ADM3-ES p4'], 'Amplify labels "ecuación:" and "respuesta:" on student pages.')
add(C, 'expression', 'expresión', 'выражение', 'вираз', ['ADM3-ES p3'], '')
add(C, 'number', 'número', 'число', 'число', ['ADM3-ES p3'], 'ru/uk "цифра" means a digit only.')
add(C, 'all clear (AC key)', 'Borrar todo', 'Очистить всё', 'Очистити все', [], 'Key name: key.ac. The key keeps its "AC" label.')
add(C, 'problem (a calculation)', 'operación', 'пример', 'приклад', [],
    '2 + 3 × 4. Not a word problem (problema, задача, задача). "Change this problem": "Cambiar esta operación", "Изменить этот пример", "Змінити цей приклад".')
add(C, 'step (of a worked problem)', 'paso', 'шаг', 'крок', [],
    '"Step 2 of 5": "Paso 2 de 5", "Шаг 2 из 5", "Крок 2 з 5". "Next step": "Siguiente paso", "Следующий шаг", "Наступний крок".')
add(C, 'digit', 'dígito', 'цифра', 'цифра', [], '"up to 15 digits": "hasta 15 dígitos", "до 15 цифр", "до 15 цифр".')
add(C, 'parentheses', 'paréntesis', 'скобки', 'дужки', [], 'Read aloud: "abre paréntesis", "открыть скобку", "відкрити дужку". uk never "скобки".')
add(C, 'power; exponent', 'potencia', 'степень', 'степінь', [],
    '"2 to the power of 4": "2 elevado a 4", "2 в степени 4", "2 у степені 4". ru степень is feminine, uk степінь masculine: "корень 4-й степени", "корінь 4-го степеня".')
add(C, 'root; cube root', 'raíz; raíz cúbica', 'корень; кубический корень', 'корінь; кубічний корінь', [],
    '"the 4th root of 16": "la raíz de índice 4 de 16", "корень 4-й степени из 16", "корінь 4-го степеня з 16".')
add(C, 'squared; cubed', 'al cuadrado; al cubo', 'в квадрате; в кубе', 'у квадраті; у кубі', [], '')
add(C, 'percent of', 'por ciento de', 'процент от', 'відсоток від', [], '"10% of 50": "10% de 50", "10% от 50", "10% від 50". The word shows in italics in the problem.')
add(C, 'point (the decimal point)', 'punto', 'точка', 'крапка', [], 'The . key. Every language types a point (Tyler).')
add(C, 'opposite (of a number)', 'opuesto', 'противоположное число', 'протилежне число', [], 'The ± key, and −(−3) = 3.')
add(C, 'left to right', 'de izquierda a derecha', 'слева направо', 'зліва направо', [], 'The order of operations.')
add(C, 'history (a list of earlier ones)', 'historial', 'история', 'історія', [], 'The Calculator\'s History panel.')
add(C, 'repeating (decimal)', 'periódico', 'в периоде', 'у періоді', [],
    '"0.16 with 6 repeating": "0.16 con 6 periódico", "0.16, 6 в периоде", "0.16, 6 у періоді".')
add(C, 'real (number)', 'real', 'действительный', 'дійсний', [],
    '"No real answer": "No hay respuesta real", "Нет действительного ответа", "Немає дійсної відповіді".')
add(C, 'put in (a number), to one student', 'Escribe', 'Впиши', 'Впиши', [],
    '"Put a number after +.": "Escribe un número después de +.", "Впиши число после +.", "Впиши число після +.".')


# ---- output
def src_text(codes):
    if not codes: return NONE
    out = []
    for c in codes:
        code, _, page = c.partition(' ')
        out.append('%s %s (%s)' % (code, page, SRC[code]) if page else '%s (%s)' % (code, SRC[code]))
    return '; '.join(out)

data = [dict(en=g['en'], es=g['es'], ru=g['ru'], uk=g['uk'], source=src_text(g['src']), note=g['note']) for g in G]
with open(os.path.join(OUT, 'tools', 'glossary.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)

def esc(s): return s.replace('|', '\\|')
md = []
cat = None
for g in G:
    if g['cat'] != cat:
        cat = g['cat']
        md += ['', '### ' + cat, '', '| English | Español (MX/US) | Русский | Українська | Source | Note |', '| --- | --- | --- | --- | --- | --- |']
    md.append('| %s | %s | %s | %s | %s | %s |' % tuple(esc(x) for x in (g['en'], g['es'], g['ru'], g['uk'], ', '.join(g['src']) or '—', g['note'])))
legend = ['| Code | Document | URL |', '| --- | --- | --- |']
for k in SRC:
    if k.startswith('NL-'): continue
    legend.append('| %s | %s | %s |' % (k, SRC_DESC[k], SRC[k]))
legend.append('| NL-YYYY-MM-LL | %s | One Drive file per month and language; full URL in tools/glossary.json |' % SRC_DESC['NL-*'])

# docs/GLOSSARY.md: each part between its markers, <!-- glossary:NAME --> and <!-- /glossary:NAME -->.
doc_path = os.path.join(OUT, 'docs', 'GLOSSARY.md')
with open(doc_path, encoding='utf-8') as f:
    doc = f.read()
for name, lines in (('legend', legend), ('words', md[1:])):
    start, end = '<!-- glossary:%s -->' % name, '<!-- /glossary:%s -->' % name
    if doc.count(start) != 1 or doc.count(end) != 1:
        raise SystemExit('docs/GLOSSARY.md: expected one %s and one %s' % (start, end))
    doc = re.sub(re.escape(start) + r'[\s\S]*?' + re.escape(end), lambda m: start + '\n' + '\n'.join(lines) + '\n' + end, doc)
with open(doc_path, 'w', encoding='utf-8') as f:
    f.write(doc)
print(len(data), 'entries')
