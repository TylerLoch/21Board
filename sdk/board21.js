/*
 * 21Board Widget SDK  (window.Board21)
 * ======================================
 * Include this in every widget, before your own scripts:
 *
 *     <script src="../../sdk/board21.js"></script>
 *
 * Then:
 *
 *     const ctx  = await Board21.ready();      // { widgetId, instance, data, config, theme, ... }
 *     render(ctx.data);
 *     Board21.on('data', render);             // content changed in another 21Board tab / import
 *     button.onclick = () => Board21.save({ count: ++count });
 *
 * Full reference: docs/WIDGET-SDK.md
 * Words come from a table, in English, Spanish, Russian, and Ukrainian: docs/WIDGET-SDK.md, "Languages".
 *
 * Talks to the board with window.postMessage, so a widget never touches
 * IndexedDB itself.
 *
 * Anywhere else, such as its own file, a local server or an AI tool's preview,
 * the SDK shows the widget in a real 21Board window: the dev window
 * (sdk/board21-dev.js), with the real title bar, resize handles, menu and
 * Settings. For that, this must be the FIRST script in <head>.
 *
 * For just the widget on its own, add #b21-bare to the address or data-dev="off"
 * to this script tag. It then runs standalone: data in localStorage, window calls
 * ignored.
 */
(function () {
  'use strict';
  // (A page rewritten with document.open() keeps its window and document, but not its <html> element: an SDK
  // from the old page doesn't count.)
  if (window.Board21 && window.Board21.page === document.documentElement) return;
  // A website open in a Mini Browser window sent its frame to one of 21Board's own pages: nothing runs there (board.js
  // does the same), and the Mini Browser empties the frame.
  for (var up = window; up !== up.parent;) {
    up = up.parent;
    try { if (up.B21_MINI_BROWSER === true) { window.stop(); return; } } catch (e) { /* another site's page: look past it */ }
  }

  var SDK_VERSION = '1.20.0';
  var PROTOCOL = 1;
  var ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  var me = document.currentScript;

  // ------------------------------------------------------------ where am I?
  //  'board': inside 21Board. The board names the widget's frame 'b21-board:…' before it loads (older
  //           boards: a same-origin parent with __board21Host). Talk to it.
  //  'dev':   anywhere else: show the widget in a real 21Board window (the dev window).
  //  'bare':  just the widget ("standalone"): #b21-bare, data-dev="off", or the dev window can't start.
  function inBoard() {
    if (window.parent !== window && /^b21-board:/.test(window.name || '')) return true;
    try { return window.parent !== window && !!(window.parent.__board21Host || window.parent.__board21); } catch (e) { return false; }
  }
  // Can the page around this one be the board? One on this site can. So can any page around one with no origin of its own:
  // an uploaded file's, the widget lab's, or one opened from disk. A page of another site can't, and never answers.
  function boardNear() {
    try { if (window.parent.document) return true; } catch (e) { /* another site's, or this page has no origin */ }
    return self.origin === 'null';
  }
  var role = inBoard() ? 'board'
    : (window.name === 'b21-bare' || /(^#|[#&])b21-bare\b/.test(location.hash) || (me && me.getAttribute('data-dev') === 'off')) ? 'bare' : 'dev';
  // showBare's own rewrite: only for this load (the next one tries the dev window again). A frame named so by the
  // dev window ("the widget on its own") keeps its name, so reloading the widget there stays on its own.
  if (window.name === 'b21-bare' && window.__board21DevNote !== undefined) window.name = '';
  var embedded = role === 'board';
  // The board's origin. (about:srcdoc and file:// pages report location.origin 'null', so self.origin is used,
  // and messages can't be origin-restricted when it's opaque.)
  var targetOrigin = (self.origin && self.origin !== 'null') ? self.origin : '*';

  var PALETTES = {
    light: {
      'bg': '#ffffff', 'surface': '#f9fafb', 'surface-2': '#f3f4f6', 'text': '#1f2937', 'muted': '#6b7280',
      'border': '#e5e7eb', 'accent': '#2563eb', 'on-accent': '#ffffff', 'accent-soft': '#eff6ff',
      'danger': '#dc2626', 'success': '#16a34a', 'warning': '#d97706',
      'font': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', 'radius': '10px'
    },
    dark: {
      'bg': '#1e1e1e', 'surface': '#262626', 'surface-2': '#2f2f2f', 'text': '#f9fafb', 'muted': '#9ca3af',
      'border': '#3a3a3a', 'accent': '#60a5fa', 'on-accent': '#0b1220', 'accent-soft': 'rgba(96,165,250,0.18)',
      'danger': '#f87171', 'success': '#4ade80', 'warning': '#fbbf24',
      'font': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', 'radius': '10px'
    }
  };

  var listeners = {};
  var context = null;
  var standalone = !embedded;
  var reqSeq = 0;
  var pending = {};
  var menuItems = [];
  var heldFiles = [];   // 'file' events that came before any listener: given to the first one (see on)
  var boardPaste = false;   // while a paste from the board (its 'paste' message) goes to the page: not passed back
  var readyResolve;
  var readyPromise = new Promise(function (r) { readyResolve = r; });

  // ---------------------------------------------------------------- helpers
  function clone(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }

  function jsonSafe(v, what) {
    if (v === undefined) return null;
    var s;
    try { s = JSON.stringify(v); } catch (err) {
      throw new Error('21Board: ' + what + ' must be JSON-serializable (' + err.message + ')');
    }
    // (A picture's or a PDF's data: URL is left out of the count: the board keeps each one once.)
    if (s && s.length > 8 * 1024 * 1024 && s.length - dataUrlChars(s) > 8 * 1024 * 1024) console.warn('21Board: ' + what + ' is ' + Math.round(s.length / 1048576) + ' MB. Keep widget data small.');
    return s === undefined ? null : JSON.parse(s);
  }
  // The characters of JSON text s that are long data: URLs, 32,768 or more each, as "data:<type>;base64,…". Found
  // with indexOf: a regular expression runs out of stack on a PDF's URL of several million characters.
  function dataUrlChars(s) {
    var n = 0, i = 0, j, e;
    while ((i = s.indexOf('"data:', i)) >= 0) {
      e = s.indexOf('"', i + 1);   // (the string's end: base64 has no quotes)
      if (e < 0) break;
      j = s.substr(i, 100).indexOf(';base64,');
      if (j > 0 && i + j < e && e - i + 1 >= 32768) n += e - i + 1;
      i = e + 1;
    }
    return n;
  }

  function emit(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    (listeners[event] || []).slice().forEach(function (fn) {
      try { fn.apply(null, args); } catch (err) { console.error('21Board listener for "' + event + '" failed:', err); }
    });
  }

  function applyTheme(theme, palette) {
    palette = palette || PALETTES[theme] || PALETTES.light;
    var root = document.documentElement;
    root.setAttribute('data-b21-theme', theme);
    root.style.colorScheme = theme;
    Object.keys(palette).forEach(function (k) { root.style.setProperty('--b21-' + k, palette[k]); });
    applyFace(palette.font);
  }

  // ---------------------------------------------------------------- Reduce motion
  // On while the board's Reduce motion is (context.lessMotion, then the motion message) or this device asks for less
  // motion. <html> then has data-b21-motion="less": every animation ends at once and no transition runs, so any widget
  // calms down. (Not a very short transition: one would hold an old size while a widget measures, as the Timer does
  // when it fits its presets.) A widget's own rules under that attribute come later in the page and win a tie.
  // Board21.lessMotion says it, and the motion event tells of a change.
  var motionMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var boardMotion = false, lessNow = null, motionCss = null;
  // (read as it is now: the device's change event comes a moment after a change)
  function lessLive() { return boardMotion || !!(motionMq && motionMq.matches); }
  function applyMotion() {
    var less = lessLive(), root = document.documentElement;
    if (less) root.setAttribute('data-b21-motion', 'less'); else root.removeAttribute('data-b21-motion');
    if (!motionCss) {
      var on = ':root[data-b21-motion="less"]';
      motionCss = document.createElement('style');
      motionCss.setAttribute('data-b21-motion-css', '');
      motionCss.textContent = on + ', ' + on + ' *, ' + on + ' *::before, ' + on + ' *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; }';
      var head = document.head || root;
      head.insertBefore(motionCss, head.firstChild);   // (first: the widget's own styles win a tie)
      if (motionMq && motionMq.addEventListener) motionMq.addEventListener('change', applyMotion); else if (motionMq && motionMq.addListener) motionMq.addListener(applyMotion);
    }
    if (context) context.lessMotion = less;
    var was = lessNow;
    lessNow = less;
    if (was !== null && was !== less) emit('motion', less);
  }

  // ---------------------------------------------------------------- the board's font
  // Inside 21Board, --b21-font starts with Inter, 21Board's font. Its face is added here, pointing at the board's fonts/
  // folder next to this script (…/sdk/board21.js), and loads at once. A widget on another site that loads this script
  // from the board gets it only if the board's site allows it (CORS). One with its own copy of the SDK gets it only if a
  // fonts/ folder is next to it. Otherwise its text is in the device's own font, the next one in --b21-font. Text a
  // widget fits to its window is fitted again once any font has loaded: a resize event (the window's, and
  // Board21.on('resize')) fires then, and when the stack changes.
  var BOARD_FACES = { 'Inter': 'Inter-21Board.woff2' };
  var sdkFile = me && me.src ? me.src.replace(/[?#].*$/, '') : '';
  var fontBase = /sdk\/board21(\.min)?\.js$/.test(sdkFile) ? sdkFile.replace(/sdk\/board21(\.min)?\.js$/, '') + 'fonts/' : '';
  var fontNow = null, facesAdded = {}, refitSoon = false;
  function applyFace(font) {
    font = String(font || '');
    var fam = (/^\s*"([^"]+)"/.exec(font) || [])[1];
    if (fam && fontBase && BOARD_FACES.hasOwnProperty(fam) && !facesAdded[fam]) {
      facesAdded[fam] = true;
      var css = document.createElement('style');
      css.setAttribute('data-b21-font', fam);
      css.textContent = '@font-face { font-family: "' + fam + '"; src: url("' + fontBase + BOARD_FACES[fam] + '") format("woff2"); font-weight: 100 900; font-style: normal; font-display: swap; }';
      (document.head || document.documentElement).appendChild(css);
      if (document.fonts && document.fonts.load) document.fonts.load('16px "' + fam + '"').catch(function () {});
    }
    if (fontNow !== null && font !== fontNow) refit();
    fontNow = font;
  }
  function refit() {
    if (refitSoon) return;
    refitSoon = true;
    setTimeout(function () {
      refitSoon = false;
      try { window.dispatchEvent(new Event('resize')); } catch (e) { /* (a very old browser) */ }
      // Board21's own 'resize' too, for a widget that fits or draws its text there: inside 21Board it otherwise
      // comes only from the board, once, before the font has arrived. (Standalone, the line above does it.)
      if (context && !standalone) emit('resize', context.window || windowInfo());
    }, 30);
  }
  // (Inter, Notes' fonts, the Calculator's letters, and any face a host put in: each refits the window once loaded.)
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);

  // #region Words
  // tests/words.js and tools/words.js load this region by its markers.
  // A widget's words, in English, Spanish, Russian, and Ukrainian: its table (Board21.words), looked up in the window's
  // language (Board21.t) or the board's (Board21.ui), with plurals, placeholders, the pseudo language, and dates. No DOM
  // here: the code after the region wires it to the page.
  var LANGS = ['en', 'es', 'ru', 'uk'];
  var PSEUDO = 'qps';   // the pseudo language, for developers: every word from the table, accented, longer, and in ［ ］
  var LOCALES = { en: 'en-US', es: 'es-US', ru: 'ru-RU', uk: 'uk-UA', qps: 'ru-RU' };
  var NAMES = { en: 'English', es: 'Español', ru: 'Русский', uk: 'Українська' };
  var IN_ENGLISH = { en: 'English', es: 'Spanish', ru: 'Russian', uk: 'Ukrainian', qps: 'the pseudo language' };   // (for messages)
  // The plural forms a row gives, by Intl.PluralRules category. Spanish may add many (exact millions), never must.
  var FORMS = { en: ['one', 'other'], es: ['one', 'other'], ru: ['one', 'few', 'many', 'other'], uk: ['one', 'few', 'many', 'other'] };
  var OPTIONAL_FORMS = { es: ['many'] };
  var KEY_RE = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)*$/;
  var PLACEHOLDER = /\{([A-Za-z0-9]+)\}/g;

  // #region Common words
  // Common words: one meaning in every widget, in English, Spanish, Russian, and Ukrainian.
  // Every key starts with b21.
  // Widgets show them with Board21.t() and data-t, like their own window words.
  // Change any text in quotes. Rules: docs/TRANSLATING.md.
  var COMMON_WORDS = {
    window: {
      'b21.start': { note: 'Button that starts a timer or a game. Often a play icon, with this as its screen reader name.',
        en: 'Start',
        es: 'Iniciar',
        ru: 'Старт',
        uk: 'Старт' },
      'b21.pause': { note: 'Button that stops for now. Start goes on from the same spot.',
        en: 'Pause',
        es: 'Pausar',
        ru: 'Пауза',
        uk: 'Пауза' },
      'b21.reset': { note: 'Button that puts a timer or a game back to its start. Not the board’s Reset…, which clears a window.',
        en: 'Reset',
        es: 'Restablecer',
        ru: 'Сбросить',
        uk: 'Скинути' },
      'b21.cancel': { note: 'Button that closes what is open and changes nothing. In the Player it puts back the video or slides that were showing.',
        en: 'Cancel',
        es: 'Cancelar',
        ru: 'Отмена',
        uk: 'Скасувати' },
      'b21.today': { note: 'The day it is now. The Calendar’s button that goes back to this month.',
        en: 'Today',
        es: 'Hoy',
        ru: 'Сегодня',
        uk: 'Сьогодні' },
      'b21.done': { note: 'Button that closes a view or an editor and goes back. Students and teachers both tap it.',
        en: 'Done',
        es: 'Listo',
        ru: 'Готово',
        uk: 'Готово' },
      'b21.now': { note: 'The time it is right now. The Clock’s button that goes back to the real time.',
        en: 'Now',
        es: 'Ahora',
        ru: 'Сейчас',
        uk: 'Зараз' },
      'b21.emoji.title': { note: 'The Symbol Picker’s name for screen readers, when the widget gives none. It never shows. Like the Widget Picker’s name.',
        en: 'Symbol Picker',
        es: 'Galería de símbolos',
        ru: 'Галерея символов',
        uk: 'Галерея символів' },
      'b21.emoji.search': { note: 'The Symbol Picker’s search box: its gray words and its name for screen readers.',
        en: 'Search symbols',
        es: 'Buscar símbolos',
        ru: 'Поиск символов',
        uk: 'Пошук символів' },
      'b21.emoji.clear': { note: 'The ✕ inside the Symbol Picker’s search box. Screen readers and a mouse’s tooltip only.',
        en: 'Clear search',
        es: 'Borrar búsqueda',
        ru: 'Очистить поиск',
        uk: 'Очистити пошук' },
      'b21.emoji.close': { note: 'The ✕ that closes the Symbol Picker. Screen readers and a mouse’s tooltip only.',
        en: 'Close',
        es: 'Cerrar',
        ru: 'Закрыть',
        uk: 'Закрити' },
      'b21.emoji.image': { note: 'What a screen reader calls one of the teacher’s own images with no name, in the Symbol Picker.', to: 'teacher',
        en: 'Image',
        es: 'Imagen',
        ru: 'Картинка',
        uk: 'Картинка' },
      'b21.emoji.add': { note: 'A button in the Symbol Picker. It opens the device’s files, to add an image of the teacher’s own. The first thing on the Mine tab, and at the end of the picker’s bottom row.', max: 20, to: 'teacher',
        en: 'Add image…',
        es: 'Agregar imagen…',
        ru: 'Добавить картинку…',
        uk: 'Додати картинку…' },
      'b21.emoji.empty': { note: 'The Mine tab of the Symbol Picker before the teacher adds an image.', to: 'teacher',
        en: 'Add your own images here.',
        es: 'Agrega aquí tus propias imágenes.',
        ru: 'Добавьте сюда свои картинки.',
        uk: 'Додайте сюди свої картинки.' },
      'b21.emoji.noRecent': { note: 'The Recent tab of the Symbol Picker before anything is picked.',
        en: 'Symbols you pick show up here.',
        es: 'Aquí aparecen los símbolos que eliges.',
        ru: 'Здесь будут выбранные символы.',
        uk: 'Тут будуть вибрані символи.' },
      'b21.emoji.name': { note: 'Gray words in the empty name box under a new image, and the box’s screen reader name. A search finds the image by it.', to: 'teacher',
        en: 'Image name',
        es: 'Nombre de la imagen',
        ru: 'Название картинки',
        uk: 'Назва картинки' },
      'b21.emoji.save': { note: 'The button under a new image. It adds the image and picks it.', max: 12, to: 'teacher',
        en: 'Add',
        es: 'Agregar',
        ru: 'Добавить',
        uk: 'Додати' },
      'b21.emoji.edit': { note: 'A button on the Mine tab. It puts a pencil on each image. Then it says Done.', max: 12, to: 'teacher',
        en: 'Edit',
        es: 'Editar',
        ru: 'Изменить',
        uk: 'Змінити' },
      'b21.emoji.change': { note: 'Screen reader name of an image with a pencil on the Mine tab, and of the step it opens. {name} is the image’s name. The colon keeps the name out of grammar cases.', to: 'teacher',
        en: 'Change {name}',
        es: 'Editar {name}',
        ru: 'Изменить: {name}',
        uk: 'Змінити: {name}' },
      'b21.emoji.delete': { note: 'A button under an image of the teacher’s own, from its pencil. Also the button after the question that deletes it.', max: 20, to: 'teacher',
        en: 'Delete image',
        es: 'Eliminar imagen',
        ru: 'Удалить картинку',
        uk: 'Видалити картинку' },
      'b21.emoji.ask': { note: 'The question after a tap on Delete image. Its buttons are Cancel and Delete image.', to: 'teacher',
        en: 'Delete this image?',
        es: '¿Eliminar esta imagen?',
        ru: 'Удалить эту картинку?',
        uk: 'Видалити цю картинку?' },
      'b21.emoji.wait': { note: 'Shown in the Symbol Picker while a big image opens. The same words as the Player’s.', to: 'teacher',
        en: 'Opening…',
        es: 'Abriendo…',
        ru: 'Открывается…',
        uk: 'Відкривається…' },
      'b21.emoji.why.type': { note: 'The Symbol Picker’s message when the file isn’t an image. Keep the file kinds as they are.', to: 'teacher',
        en: 'Can’t show that file. Choose a PNG, JPEG, GIF, WebP, AVIF, or SVG.',
        es: 'No se puede mostrar ese archivo. Elige un PNG, JPEG, GIF, WebP, AVIF o SVG.',
        ru: 'Не удаётся показать этот файл. Выберите PNG, JPEG, GIF, WebP, AVIF или SVG.',
        uk: 'Не вдається показати цей файл. Виберіть PNG, JPEG, GIF, WebP, AVIF або SVG.' },
      'b21.emoji.why.heic': { note: 'When the file is a HEIC, the kind an iPhone makes, which a browser can’t show. The same words as the Player’s.', to: 'teacher',
        en: 'Can’t show a HEIC photo. Save it as a JPEG first.',
        es: 'No se puede mostrar una foto HEIC. Primero guárdala como JPEG.',
        ru: 'Не удаётся показать фото HEIC. Сначала сохраните его как JPEG.',
        uk: 'Не вдається показати фото HEIC. Спочатку збережіть його як JPEG.' },
      'b21.emoji.why.big': { note: 'When the file is over 25 MB. The same words as the Player’s.', to: 'teacher',
        en: 'That file is over 25 MB. Choose a smaller one.',
        es: 'Ese archivo pesa más de 25 MB. Elige uno más pequeño.',
        ru: 'Этот файл больше 25 МБ. Выберите поменьше.',
        uk: 'Цей файл більший за 25 МБ. Виберіть менший.' },
      'b21.emoji.why.pixels': { note: 'When the image has too many pixels to open.', to: 'teacher',
        en: 'That image is too large. Choose a smaller one.',
        es: 'Esa imagen es demasiado grande. Elige una más pequeña.',
        ru: 'Эта картинка слишком большая. Выберите поменьше.',
        uk: 'Ця картинка завелика. Виберіть меншу.' },
      'b21.emoji.why.broken': { note: 'When the file is damaged or can’t be read.', to: 'teacher',
        en: 'Couldn’t open that image. Try another one.',
        es: 'No se pudo abrir esa imagen. Prueba con otra.',
        ru: 'Не удалось открыть эту картинку. Попробуйте другую.',
        uk: 'Не вдалося відкрити цю картинку. Спробуйте іншу.' },
      'b21.emoji.results': { note: 'The search results’ name for screen readers. It never shows.',
        en: 'Search results',
        es: 'Resultados',
        ru: 'Результаты поиска',
        uk: 'Результати пошуку' },
      'b21.emoji.found': { note: 'Screen readers, after each search: how many emoji and images it found. It never shows. Russian and Ukrainian say Found, since символ is also a typed letter.',
        en: { one: '{n} symbol', other: '{n} symbols' },
        es: { one: '{n} símbolo', other: '{n} símbolos' },
        ru: { one: 'Найдено: {n}', few: 'Найдено: {n}', many: 'Найдено: {n}', other: 'Найдено: {n}' },
        uk: { one: 'Знайдено: {n}', few: 'Знайдено: {n}', many: 'Знайдено: {n}', other: 'Знайдено: {n}' } },
      'b21.emoji.none': { note: 'When a search finds no emoji. A student may read it.',
        en: 'No matches. Try another word.',
        es: 'Sin resultados. Prueba con otra palabra.',
        ru: 'Ничего не найдено. Попробуй другое слово.',
        uk: 'Нічого не знайдено. Спробуй інше слово.' },
      'b21.emoji.failed': { note: 'When the emoji can’t load, such as from a page opened from disk.',
        en: 'The emoji didn’t load. Try again later.',
        es: 'Los emojis no se cargaron. Inténtalo más tarde.',
        ru: 'Эмодзи не загрузились. Попробуй позже.',
        uk: 'Емодзі не завантажилися. Спробуй пізніше.' },
      'b21.emoji.tab.recent': { note: 'The Symbol Picker’s first tab: the emoji and images picked last. A word under a small picture, about 10 letters at most.',
        en: 'Recent',
        es: 'Recientes',
        ru: 'Недавние',
        uk: 'Нещодавні' },
      'b21.emoji.tab.mine': { note: 'A tab: the teacher’s own images. Feminine in Spanish, for imágenes.', to: 'teacher',
        en: 'Mine',
        es: 'Mías',
        ru: 'Мои',
        uk: 'Мої' },
      'b21.emoji.tab.school': { note: 'A tab: class pictures.',
        en: 'School',
        es: 'Escuela',
        ru: 'Школа',
        uk: 'Школа' },
      'b21.emoji.tab.faces': { note: 'A tab: faces, people, and hands.',
        en: 'Faces',
        es: 'Caritas',
        ru: 'Смайлики',
        uk: 'Смайлики' },
      'b21.emoji.tab.nature': { note: 'A tab: animals, plants, and weather.',
        en: 'Nature',
        es: 'Naturaleza',
        ru: 'Природа',
        uk: 'Природа' },
      'b21.emoji.tab.food': { note: 'A tab: food and drink.',
        en: 'Food',
        es: 'Comida',
        ru: 'Еда',
        uk: 'Їжа' },
      'b21.emoji.tab.places': { note: 'A tab: places and ways to travel.',
        en: 'Places',
        es: 'Lugares',
        ru: 'Места',
        uk: 'Місця' },
      'b21.emoji.tab.play': { note: 'A tab: sports, games, and parties.',
        en: 'Play',
        es: 'Juegos',
        ru: 'Игры',
        uk: 'Ігри' },
      'b21.emoji.tab.objects': { note: 'A tab: things, such as tools, clothes, and books.',
        en: 'Objects',
        es: 'Objetos',
        ru: 'Предметы',
        uk: 'Предмети' },
      'b21.emoji.tab.symbols': { note: 'A tab: hearts, arrows, signs, and flags. Not the word in “Search symbols”, which searches every tab.',
        en: 'Signs',
        es: 'Signos',
        ru: 'Знаки',
        uk: 'Знаки' },
      'b21.emoji.group.subjects': { note: 'A heading on the School tab: reading, math, science, and more.',
        en: 'Subjects',
        es: 'Materias',
        ru: 'Уроки',
        uk: 'Уроки' },
      'b21.emoji.group.supplies': { note: 'A heading on the School tab: crayons, scissors, folders, and more.',
        en: 'Supplies',
        es: 'Útiles',
        ru: 'Принадлежности',
        uk: 'Приладдя' },
      'b21.emoji.group.routines': { note: 'A heading on the School tab: parts of the day, such as line up, clean up, or a bathroom break.',
        en: 'Routines',
        es: 'Rutinas',
        ru: 'Режим',
        uk: 'Режим дня' },
      'b21.emoji.group.feelings': { note: 'A heading on the School tab: feelings, as in Zones.',
        en: 'Feelings',
        es: 'Emociones',
        ru: 'Эмоции',
        uk: 'Емоції' },
      'b21.emoji.group.food': { note: 'A heading on the School tab: snack and lunch.',
        en: 'Food',
        es: 'Comida',
        ru: 'Еда',
        uk: 'Їжа' },
      'b21.emoji.group.play': { note: 'A heading on the School tab: recess, PE, and games.',
        en: 'Play',
        es: 'Juegos',
        ru: 'Игры',
        uk: 'Ігри' },
      'b21.emoji.group.places': { note: 'A heading on the School tab: places in and out of school.',
        en: 'Places',
        es: 'Lugares',
        ru: 'Места',
        uk: 'Місця' },
      'b21.emoji.group.people': { note: 'A heading on the School tab: teachers, students, and friends.',
        en: 'People',
        es: 'Personas',
        ru: 'Люди',
        uk: 'Люди' }
    }
  };
  // #endregion Common words

  var hasOwn = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  var isCode = function (c) { return typeof c === 'string' && (LANGS.indexOf(c) >= 0 || c === PSEUDO); };
  var blank = function (v) { return v == null || v === '' || (typeof v === 'string' && !v.trim()); };
  // "a", "a and b", "a, b, and c"
  function andList(items) {
    return items.length < 3 ? items.join(' and ') : items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  }

  // The language at the end of a frame's name, 'b21-board:<window>;<language>', or English. (A name may end in ';calm'
  // after that: see Reduce motion.)
  function langFromName(name) {
    var m = /^b21-board:[^;]*;([a-z]+)$/.exec(String(name || '').replace(/;calm$/, ''));
    return m && isCode(m[1]) ? m[1] : 'en';
  }
  // b21-lang=<language> in the address's #, or English.
  function langFromHash(hash) {
    var m = /(?:^#|[#&])b21-lang=([a-z]+)(?=&|$)/.exec(String(hash || ''));
    return m && isCode(m[1]) ? m[1] : 'en';
  }
  // The board's word for the window's language wins, when it is one.
  function confirmLang(sent, current) { return isCode(sent) ? sent : current; }
  // The board's locale, when it is one for the window's language ('es-MX' in a Spanish window). Else null, so dates
  // follow the window's words and not the device's language.
  function localeFrom(sent, lang) {
    var base = String(LOCALES[lang] || 'en-US').split('-')[0];
    return typeof sent === 'string' && new RegExp('^' + base + '(-|$)', 'i').test(sent) ? sent : null;
  }

  // ---- Plurals, placeholders, and the pseudo language
  var pluralRules = {};
  function pluralOf(n, locale) {
    if (typeof Intl === 'undefined' || !Intl.PluralRules) return 'other';
    var r = pluralRules[locale] || (pluralRules[locale] = new Intl.PluralRules(locale));
    return r.select(Number(n));
  }
  // The names of the placeholders in a text, or in every form of a plural one.
  function placeholders(value) {
    var out = [], texts = typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.keys(value).map(function (k) { return value[k]; }) : [];
    texts.forEach(function (t) { String(t).replace(PLACEHOLDER, function (m, name) { if (out.indexOf(name) < 0) out.push(name); return m; }); });
    return out.sort();
  }
  // {name} filled with String(vars.name), as plain text. One with no value stays as it is.
  function fill(text, vars) {
    var unfilled = [];
    var out = String(text).replace(PLACEHOLDER, function (m, name) {
      if (vars != null && typeof vars === 'object' && hasOwn(vars, name) && vars[name] !== undefined) return String(vars[name]);
      if (unfilled.indexOf(name) < 0) unfilled.push(name);
      return m;
    });
    return { text: out, unfilled: unfilled };
  }
  var ACCENTS = {
    a: 'à', b: 'ƀ', c: 'ç', d: 'ď', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ĺ', m: 'ɱ', n: 'ñ', o: 'ö', p: 'þ', q: 'ʠ', r: 'ŕ', s: 'š',
    t: 'ţ', u: 'ü', v: 'ṽ', w: 'ŵ', x: 'ẋ', y: 'ý', z: 'ž', A: 'À', B: 'Ɓ', C: 'Ç', D: 'Ď', E: 'É', F: 'Ƒ', G: 'Ĝ', H: 'Ĥ', I: 'Í', J: 'Ĵ', K: 'Ķ', L: 'Ĺ',
    M: 'Ṁ', N: 'Ñ', O: 'Ö', P: 'Þ', Q: 'Ǫ', R: 'Ŕ', S: 'Ŝ', T: 'Ţ', U: 'Ü', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ', Y: 'Ý', Z: 'Ž'
  };
  // English in look-alike letters, with one Cyrillic letter, padded to `longest`, inside ［ ］. Placeholders stay.
  function pseudoText(en, longest) {
    var s = String(en == null ? '' : en).replace(/\{[A-Za-z0-9]+\}|[A-Za-z]/g, function (c) { return c.length > 1 ? c : ACCENTS[c]; }) + 'д';
    while (s.length < longest) s += '·';
    return '［' + s + '］';
  }
  // A window row in the pseudo language: a text, or its forms by Russian rules (one from English one; few, many, and
  // other from English other), each as long as that form's longest Spanish, Russian, or Ukrainian.
  function pseudo(row) {
    var formOf = function (v, f) { return typeof v === 'string' ? v : v && typeof v === 'object' && typeof v[f] === 'string' ? v[f] : ''; };
    var longest = function (f) { return Math.max.apply(null, ['es', 'ru', 'uk'].map(function (l) { return formOf(row[l], f).length; })); };
    var en = row.en;
    if (en && typeof en === 'object') {
      var out = {};
      FORMS.ru.forEach(function (f) { out[f] = pseudoText(f === 'one' && en.one != null ? en.one : en.other, longest(f)); });
      return out;
    }
    return pseudoText(en, longest(null));
  }
  // The Latin words of two or more letters outside ［ ］: English the pseudo language left.
  function auditText(text) {
    var s = String(text == null ? '' : text), was;
    do { was = s; s = s.replace(/［[^［］]*］/g, ' '); } while (s !== was);   // (innermost first: a row's words can hold another's)
    return s.replace(/［[^］]*$/, ' ').match(/[A-Za-zÀ-ɏ]{2,}/g) || [];
  }

  // ---- The part of the day an hour (0 to 23) is in: night, morning from 4, afternoon from noon, and evening from the hour
  // each language says so. The Clock, the Weather, and every time of day in words go by it.
  var EVENING = { es: 19, ru: 17, uk: 17 };
  var DAY_WORDS = { ru: { night: 'ночи', morning: 'утра', afternoon: 'дня', evening: 'вечера' }, uk: { night: 'ночі', morning: 'ранку', afternoon: 'дня', evening: 'вечора' } };
  function dayPart(hour, locale) {
    var lang = String(locale || 'en-US').slice(0, 2).toLowerCase();
    return hour < 4 ? 'night' : hour < 12 ? 'morning' : hour < (hasOwn(EVENING, lang) ? EVENING[lang] : 18) ? 'afternoon' : 'evening';
  }

  // ---- Numbers and dates. Numbers always in English form; dates in the window's locale.
  var format = {
    number: function (n, options) { return new Intl.NumberFormat('en-US', options).format(n); },
    // 12-hour unless the options ask, with the time of day in words in Russian and Ukrainian ('3:05 дня').
    date: function (date, options, locale) {
      var o = {}, lang = String(locale || 'en-US').slice(0, 2).toLowerCase(), words = null;
      for (var k in options) if (hasOwn(options, k)) o[k] = options[k];
      if (o.hour !== undefined && o.hour12 === undefined && o.hourCycle === undefined) {
        o.hourCycle = 'h12';
        if (hasOwn(DAY_WORDS, lang)) { words = DAY_WORDS[lang]; o.dayPeriod = 'short'; }
      }
      var d = new Date(date), f = new Intl.DateTimeFormat(locale, o), s;
      if (words) {   // (our own hours and words: Intl has others)
        var h = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: o.timeZone }).formatToParts(d).filter(function (p) { return p.type === 'hour'; })[0];
        s = f.formatToParts(d).map(function (p) { return p.type === 'dayPeriod' ? words[dayPart(+h.value, lang)] : p.value; }).join('');
      } else s = f.format(d);
      if (lang === 'uk') s = s.replace(/ʼ/g, '’');   // (the apostrophe the tables use)
      return s;
    },
    list: function (items, type, locale) {
      items = Array.prototype.map.call(items || [], String);
      if (typeof Intl === 'undefined' || !Intl.ListFormat) return items.join(', ');
      return new Intl.ListFormat(locale, { type: type === 'or' ? 'disjunction' : 'conjunction', style: 'long' }).format(items);
    },
    plural: function (n, locale) { return pluralOf(n, locale); },
    dayPart: dayPart,
    capital: function (text, locale) {
      var s = String(text == null ? '' : text), n = /^[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(s) ? 2 : 1;
      return s.slice(0, n).toLocaleUpperCase(locale) + s.slice(n);
    }
  };

  // ---- A page's words: its tables, and lookups in its language. opts: { lang: () => code, say: (level, text) }.
  // Each problem is said once (per key, or per key and language), and counted for report().
  function createWords(opts) {
    var lang = opts.lang, say = opts.say || function () {};
    var rows = { window: {}, board: {} }, said = {}, missing = [], fallback = [];
    var once = function (id, level, text) { if (!said[id]) { said[id] = true; say(level, text); } };
    var note = function (list, key) { if (list.indexOf(key) < 0) list.push(key); };
    function add(table) {
      if (!table || typeof table !== 'object' || Array.isArray(table)) { say('error', '21Board: words() takes a table: { window, board }.'); return; }
      var need = [];
      ['window', 'board'].forEach(function (sec) {
        var src = table[sec];
        if (!src || typeof src !== 'object') return;
        Object.keys(src).forEach(function (key) {
          var row = src[key];
          if (/^b21\./.test(key)) { once('common ' + key, 'warn', '21Board: "' + key + '" is a common word. Use it without a row.'); return; }
          if (!row || typeof row !== 'object') return;
          delete rows[sec === 'window' ? 'board' : 'window'][key];
          rows[sec][key] = row;
          var lacking = sec === 'window' ? LANGS.filter(function (l) { return blank(row[l]); }) : [];
          if (lacking.length) need.push(key + ': ' + andList(lacking.map(function (l) { return IN_ENGLISH[l]; })) + '.');
        });
      });
      if (need.length) say('warn', '21Board: ' + need.length + (need.length === 1 ? ' row needs' : ' rows need') + ' more languages. ' + need.join(' '));
    }
    function find(key) {
      if (hasOwn(COMMON_WORDS.window, key)) return { row: COMMON_WORDS.window[key], board: false };
      if (hasOwn(rows.window, key)) return { row: rows.window[key], board: false };
      if (hasOwn(rows.board, key)) return { row: rows.board[key], board: true };
      return null;
    }
    // The row's form for n, in its language: a missing form uses other, then English (Spanish many uses other, as usual).
    function form(key, row, value, l, n) {
      if (!value || typeof value !== 'object') return value;
      var cat = n == null ? 'other' : pluralOf(n, LOCALES[l]);
      if (!blank(value[cat])) return value[cat];
      if (!blank(value.other)) {
        if (!(l === 'es' && cat === 'many')) {
          note(fallback, key);
          once('form ' + l + ' ' + key, 'warn', '21Board: "' + key + '" in ' + IN_ENGLISH[l] + ' has no ' + cat + ' form, so it shows the other form.');
        }
        return value.other;
      }
      if (l === 'en') return null;
      note(fallback, key);
      once('lang ' + l + ' ' + key, 'warn', '21Board: "' + key + '" has no ' + IN_ENGLISH[l] + ', so it shows in English.');
      return form(key, row, row.en, 'en', n);
    }
    function text(key, vars, ui) {
      key = String(key);
      var hit = find(key), n = vars != null && typeof vars === 'object' ? vars.n : undefined;
      var l = ui || (hit && hit.board) ? 'en' : lang(), value;
      if (hit && l === PSEUDO) {
        value = pseudo(hit.row);
        if (typeof value === 'object') value = value[n == null ? 'other' : pluralOf(n, LOCALES.qps)];
      } else if (hit) {
        value = hit.row[l];
        if (blank(value) && l !== 'en') {
          note(fallback, key);
          once('lang ' + l + ' ' + key, 'warn', '21Board: "' + key + '" has no ' + IN_ENGLISH[l] + ', so it shows in English.');
          value = hit.row.en; l = 'en';
        }
        value = form(key, hit.row, value, l, n);
      }
      if (blank(value) || typeof value !== 'string') {
        note(missing, key);
        once('missing ' + key, 'error', '21Board: no words for "' + key + '". Add it to the words table.');
        return key;
      }
      var r = fill(value, vars);
      if (r.unfilled.length) once('fill ' + key, 'error', '21Board: "' + key + '" needs a value for ' + andList(r.unfilled.map(function (p) { return '{' + p + '}'; })) + '.');
      return r.text;
    }
    return {
      add: add,
      t: function (key, vars) { return text(key, vars, false); },
      ui: function (key, vars) { return text(key, vars, true); },
      report: function () { return { missing: missing.slice(), fallback: fallback.slice() }; }
    };
  }

  var Words = {
    LANGS: LANGS, PSEUDO: PSEUDO, LOCALES: LOCALES, NAMES: NAMES, IN_ENGLISH: IN_ENGLISH, FORMS: FORMS, OPTIONAL_FORMS: OPTIONAL_FORMS,
    KEY_RE: KEY_RE, COMMON_WORDS: COMMON_WORDS,
    isCode: isCode, langFromName: langFromName, langFromHash: langFromHash, confirm: confirmLang, localeFrom: localeFrom,
    htmlLang: function (lang) { return lang === PSEUDO ? 'en-XA' : LOCALES[lang] || 'en-US'; },
    placeholders: placeholders, fill: fill, plural: pluralOf, pseudo: pseudo, auditText: auditText, andList: andList,
    format: format, create: createWords
  };
  // #endregion Words

  // ------------------------------------------------------------ the window's language
  // Known before any widget script runs, so Board21.t() is right from the start: inside 21Board from the frame's name
  // (the board names it 'b21-board:<window>;<language>' before it loads), on its own from #b21-lang=… in the address.
  // The dev window's own page has none: the widget's frame inside it decides.
  var language = role === 'board' ? Words.langFromName(window.name) : role === 'bare' ? Words.langFromHash(location.hash) : 'en';
  var boardLocale = null;   // context.locale, once the board has sent context.language, if it suits that language
  var book = Words.create({ lang: function () { return language; }, say: function (level, text) { console[level](text); } });
  function currentLocale() { return boardLocale || Words.LOCALES[language]; }
  // <html lang> for screen readers' voices, and translate="no": 21Board has its own languages, and a browser's page
  // translation would send a window's words, names included, away. A page written in another language keeps its own
  // lang while its window is English.
  var ownLang = document.documentElement.getAttribute('lang') || '';
  function markLanguage() {
    var root = document.documentElement;
    root.lang = language === 'en' && ownLang && !/^en(-|$)/i.test(ownLang) ? ownLang : Words.htmlLang(language);
    root.setAttribute('translate', 'no');
  }
  // data-t="key" → the element's text; data-t-aria-label="key" (and -title, -placeholder, -alt, -aria-description) → that
  // attribute. Each from Board21.t().
  var DATA_T = [['data-t', ''], ['data-t-aria-label', 'aria-label'], ['data-t-title', 'title'], ['data-t-placeholder', 'placeholder'], ['data-t-alt', 'alt'], ['data-t-aria-description', 'aria-description']];
  var DATA_T_SEL = DATA_T.map(function (d) { return '[' + d[0] + ']'; }).join(',');
  function applyWords(root) {
    root = root || document;
    if (!root.querySelectorAll) return;
    var els = Array.prototype.slice.call(root.querySelectorAll(DATA_T_SEL));
    if (root.nodeType === 1 && root.matches && root.matches(DATA_T_SEL)) els.unshift(root);
    els.forEach(function (el) {
      DATA_T.forEach(function (d) {
        var key = el.getAttribute(d[0]);
        if (!key) return;
        var text = book.t(key);
        if (d[1]) { if (el.getAttribute(d[1]) !== text) el.setAttribute(d[1], text); } else if (el.textContent !== text) el.textContent = text;
      });
    });
  }
  // The board's language for the window, when it sends one (from Phase 1b), at init. Older boards send none: the
  // context then gets the window's own.
  function takeLanguage(ctx) {
    if (Words.isCode(ctx.language)) {
      var was = language;
      language = Words.confirm(ctx.language, language);
      boardLocale = Words.localeFrom(ctx.locale, language);
      if (language !== was) { markLanguage(); if (document.readyState !== 'loading') applyWords(document); }
    } else ctx.language = language;
    if (ctx.uiLanguage == null) ctx.uiLanguage = 'en';
    if (ctx.uiLocale == null) ctx.uiLocale = 'en-US';
  }
  // For the pseudo language's check (tests): the English a page still shows, and what doesn't fit its box or the window.
  // It skips <title>, scripts, styles, inputs, text boxes, translate="no" below <html>, hidden elements, and the SDK's own
  // standalone menu and note (data-b21-chrome). A box is cut only where a word is, so it skips:
  //   1. a word's own pseudo words inside another's (［…］ in ［…］), stripped innermost first;
  //   2. an element with no letter in its own text and no data-t: digits and dials read the same in every language;
  //   3. an element clipped to nothing (clip-path inset(50%), or 1 px or less both ways): screen reader text and live regions;
  //   4. "taller than its box" where the box is trimmed to its letters on purpose (text-box-trim);
  //   5. "wider" and "taller" on a box that scrolls, and "outside the window" inside one;
  //   6. "taller than its box" where the box doesn't clip and its letters reach past it by under half their size.
  function audit() {
    var missed = [], cut = [], W = window.innerWidth, H = window.innerHeight, ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
    var name = function (el, text) { return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (text ? ' "' + text.slice(0, 40) + '"' : ''); };
    (function walk(el) {
      if (/^(SCRIPT|STYLE|TITLE|TEMPLATE|NOSCRIPT|INPUT|TEXTAREA)$/.test(el.tagName) || el.isContentEditable || el.hasAttribute('data-b21-chrome') ||
        (el !== document.documentElement && el.getAttribute('translate') === 'no')) return;
      var cs = getComputedStyle(el);
      if (cs.display === 'none') return;
      var own = '';
      for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) own += c.nodeValue;
      own = own.replace(/\s+/g, ' ').trim();
      if (cs.visibility !== 'hidden' && el.getClientRects().length) {
        if (own && Words.auditText(own).length) missed.push(own);
        ATTRS.forEach(function (a) { var v = el.getAttribute(a); if (v && Words.auditText(v).length) missed.push(a + ': ' + v); });
        var r = el.getBoundingClientRect();
        if ((/\p{L}/u.test(own) || DATA_T.some(function (d) { return el.hasAttribute(d[0]); })) && !/inset\(50%/.test(cs.clipPath) && !(r.width <= 1 && r.height <= 1)) {
          var why = [], scrolls = /auto|scroll/.test(cs.overflowX + ' ' + cs.overflowY), inScroll = false;
          for (var up = el.parentElement; up && !inScroll; up = up.parentElement) { var us = getComputedStyle(up); inScroll = /auto|scroll/.test(us.overflowX + ' ' + us.overflowY); }
          var trimmed = !!cs.textBoxTrim && cs.textBoxTrim !== 'none', spills = el.scrollHeight - el.clientHeight;
          if (!scrolls && el.scrollWidth > el.clientWidth + 1) why.push('wider than its box');
          if (!scrolls && !trimmed && spills > 1 && !(cs.overflowY === 'visible' && spills < parseFloat(cs.fontSize) / 2)) why.push('taller than its box');
          if (!inScroll && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) why.push('outside the window');
          if (why.length) cut.push(name(el, own) + ': ' + why.join(', '));
        }
      }
      for (var k = el.firstElementChild; k; k = k.nextElementSibling) walk(k);
    })(document.body || document.documentElement);
    return { missed: missed, cut: cut };
  }

  var newsSeen = 0;        // the last news from the board this page has heard, by the board's count (sent with each save)
  var isEditing = false;   // Board21.editing()

  function post(type, payload) {
    if (standalone) return;
    var msg = { b21: PROTOCOL, type: type };
    if (payload) Object.keys(payload).forEach(function (k) { msg[k] = payload[k]; });
    window.parent.postMessage(msg, targetOrigin);
  }

  function request(type, payload) { return readyPromise.then(function () { return send(type, payload); }); }
  function send(type, payload) {
    if (standalone) return standaloneRequest(type, payload);
    return new Promise(function (resolve, reject) {
      var id = ++reqSeq;
      pending[id] = { resolve: resolve, reject: reject };
      post(type, Object.assign({ reqId: id }, payload));
      setTimeout(function () {
        if (pending[id]) { delete pending[id]; reject(new Error('21Board did not respond to "' + type + '"')); }
      }, 15000);
    });
  }
  // A save that couldn't be stored is the board's to say and to try again. A widget that doesn't wait for the answer logs
  // no error. One that does still gets it.
  function quiet(p) { p.catch(function () {}); return p; }

  // A save before ready: from a tap or a key that came before the window's own content did, so it was made from an empty
  // window. Where something is saved, that stays and this one is dropped: its promise still resolves, and ready() gives
  // the widget what is saved. Where nothing is, the latest one is the window's: it's saved, and ready() gives it back.
  // kind: 'data' or 'config'.
  var early = {}, earlySent = {};
  function keepEarly(kind, value) {
    early[kind] = value;
    return quiet(readyPromise.then(function () { return earlySent[kind] || true; }));
  }
  // (Sent as the context comes, before ready() resolves: a save the widget makes in ready() is newer, and goes after it.)
  function takeEarly(kind, type) {
    if (early[kind] == null || context[kind] != null) return;
    context[kind] = early[kind];
    var payload = {};
    payload[kind] = withImages(early[kind]);
    earlySent[kind] = send(type, payload);
  }

  // ------------------------------------------------------- standalone mode
  // The widget's manifest block, if it has one:
  //   <script type="application/json" id="board21-widget">{"id": "my-widget", "name": "My Widget", "window": {...}}</script>
  var manifest = null;
  function readManifest() {
    if (manifest) return manifest;
    try { var el = document.getElementById('board21-widget'); manifest = el ? JSON.parse(el.textContent) || {} : {}; } catch (e) { manifest = {}; }
    return manifest;
  }
  function standaloneId() {
    var m = readManifest();
    if (m && ID_RE.test(m.id || '')) return m.id;
    var p = location.pathname.match(/widgets\/([^/]+)\//);
    return p ? p[1] : 'widget';
  }
  // Kept in localStorage by widget id (an AI tool's preview may change its address on every load, or block
  // storage: then it lasts until the page reloads).
  var memStore = null;
  function standaloneKey() { return '21board:standalone:' + standaloneId(); }
  function standaloneStore() {
    try { var v = localStorage.getItem(standaloneKey()); if (v) return JSON.parse(v) || {}; } catch (e) { /* blocked */ }
    return memStore ? JSON.parse(memStore) : {};
  }

  function standaloneRequest(type, payload) {
    var s = standaloneStore();
    if (type === 'save') s.data = payload.data;
    else if (type === 'saveConfig') s.config = payload.config;
    else if (type === 'getInfo') return Promise.resolve(windowInfo());
    else return Promise.resolve(null);
    memStore = JSON.stringify(s);
    try { localStorage.setItem(standaloneKey(), memStore); } catch (e) { /* storage blocked: memory only */ }
    return Promise.resolve(true);
  }

  function windowInfo() {
    return { width: window.innerWidth, height: window.innerHeight, maximized: false, focused: document.hasFocus(), zoom: 1 };
  }

  function startStandalone() {
    if (context) return;
    standalone = true;
    var s = standaloneStore();
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var theme = mq && mq.matches ? 'dark' : 'light';
    var man = readManifest();
    // Inter where its file is on the page's own site (or both are on disk); elsewhere, as in an AI tool's preview, the
    // device's font, and nothing is fetched.
    var here = false;
    try { var fb = new URL(fontBase); here = !!fontBase && (fb.origin === location.origin || (fb.protocol === 'file:' && location.protocol === 'file:')); } catch (e) { here = false; }
    var paletteOf = function (t) { return here ? Object.assign({}, PALETTES[t], { font: '"Inter", ' + PALETTES[t].font }) : PALETTES[t]; };
    context = {
      standalone: true, sdkVersion: SDK_VERSION, boardVersion: null,
      widgetId: standaloneId(), widgetName: String(man.name || document.title || 'Widget'), widgetVersion: String(man.version || ''), instance: 1,
      data: s.data === undefined ? null : takeImages(s.data), config: s.config === undefined ? null : takeImages(s.config), pin: null, locked: false,
      theme: theme, palette: paletteOf(theme), window: windowInfo(),
      locale: navigator.language || 'en-US', language: language, uiLanguage: 'en', uiLocale: 'en-US', devMode: true, host: 'standalone', timers: [], schedule: null,
      lessMotion: lessLive()   // (the device's own setting: see applyMotion)
    };
    applyTheme(theme, context.palette);
    window.addEventListener('resize', function () { emit('resize', windowInfo()); });
    // Follow the device's light/dark setting, as the board does with "Auto".
    if (mq) {
      var onTheme = function () {
        var t = mq.matches ? 'dark' : 'light';
        context.theme = t; context.palette = paletteOf(t); applyTheme(t, context.palette); emit('theme', t, context.palette);
      };
      if (mq.addEventListener) mq.addEventListener('change', onTheme); else if (mq.addListener) mq.addListener(onTheme);
    }
    console.info('21Board SDK: running on its own, outside 21Board. Data is kept in localStorage.');
    takeEarly('data', 'save'); takeEarly('config', 'saveConfig');
    readyResolve(context);
    renderStandaloneMenu();
  }

  // A menu item (or a swatch or choice inside a row, or an item in a submenu) by id.
  function findMenuItem(id) {
    for (var k = 0; k < menuItems.length; k++) {
      var i = menuItems[k], row = i.swatches || i.choices || (Array.isArray(i.sub) ? i.sub : null);
      if (row) { for (var j = 0; j < row.length; j++) if (row[j] && !row[j].heading && !row[j].separator && row[j].id === id) return row[j]; }
      else if (!i.heading && !i.separator && i.id === id) return i;
    }
    return null;
  }

  // A tiny stand-in for the window menu, so custom menu items can be tested standalone.
  var standaloneMenuBtn = null;
  var CHAR = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\s\S]/g;   // one character (an emoji too)
  function renderStandaloneMenu() {
    if (!standalone || !document.body) return;
    if (!menuItems.length) { if (standaloneMenuBtn) { standaloneMenuBtn.remove(); standaloneMenuBtn = null; } return; }
    if (!standaloneMenuBtn) {
      standaloneMenuBtn = document.createElement('select');
      standaloneMenuBtn.setAttribute('data-b21-chrome', '');
      standaloneMenuBtn.title = 'Window menu items';
      standaloneMenuBtn.style.cssText = 'position:fixed;top:6px;right:6px;z-index:2147483647;font:12px system-ui;opacity:.85';
      standaloneMenuBtn.addEventListener('change', function () {
        var id = standaloneMenuBtn.value; standaloneMenuBtn.value = '';
        var item = findMenuItem(id);
        if (item && !item.disabled) emit('menu', id, item);
      });
      document.body.appendChild(standaloneMenuBtn);
    }
    var opt = function (id, label, checked) {
      return '<option value="' + String(id).replace(/"/g, '&quot;') + '">' + (checked ? '\u2713 ' : '') + String(label).replace(/</g, '&lt;') + '</option>';
    };
    // As in the board: at most 24 items, 12 swatches or choices per row, 3 characters of a choice's label, and 16 items in a
    // submenu ("Count down to: Winter break"), one level deep.
    var line = '<option disabled>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</option>';
    standaloneMenuBtn.innerHTML = '<option value="">Menu \u25be</option>' + menuItems.slice(0, 24).map(function (i) {
      if (i.separator) return line;
      if (i.heading) return '<option disabled>\u2014 ' + String(i.label).replace(/</g, '&lt;') + ' \u2014</option>';
      if (i.swatches) return i.swatches.slice(0, 12).map(function (s) { return opt(s.id, i.label + ': ' + s.label, s.checked); }).join('');
      if (Array.isArray(i.sub)) return i.sub.slice(0, 16).filter(function (x) { return !x.sub; }).map(function (x) {
        if (x.separator) return line;
        var label = String(i.label) + ': ' + String(x.label);
        return x.heading || x.disabled ? '<option disabled>' + label.replace(/</g, '&lt;') + '</option>' : opt(x.id, label, x.checked);
      }).join('');
      if (i.choices) return i.choices.slice(0, 12).map(function (c) { return opt(c.id, i.label + ': ' + (c.label.match(CHAR) || []).slice(0, 3).join(''), c.checked); }).join('');
      return i.disabled ? '<option disabled>' + String(i.label).replace(/</g, '&lt;') + '</option>' : opt(i.id, i.label, i.checked);
    }).join('');
  }

  // ---------------------------------------------------------- live.show
  // What the window shows and never saves, the same on two live devices. n counts the changes, and both keep the one with
  // the higher count, or, where that's the same, the higher device key's: two people changed it at once, or nobody did and
  // each started with something of its own, such as a random question. So the two always end alike.
  var shown = { v: null, n: 0, by: '', told: false, held: false, fast: false, at: 0 };
  var meLive = function () { return (context && context.live && context.live.me) || ''; };
  var sameValue = function (a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); };
  function sayShow(fast) { post('twin', { m: { b21: 'show', v: shown.v, n: shown.n, by: shown.by || meLive() }, fast: !!fast }); }
  // As the two go live, and as a window loads while they are: each says what it shows, and hears what the other does.
  function askShow() { if (shown.told && Board21.live.on) sayShow(); }
  function heardShow(m) {
    var n = Number(m.n) || 0, by = String(m.by || ''), mine = shown.by || meLive();
    if (n > shown.n || (n === shown.n && by > mine)) {
      var news = !sameValue(m.v, shown.v);
      shown.v = m.v === undefined ? null : m.v; shown.n = n; shown.by = by;
      if (!shown.told) shown.held = true;   // (the widget hasn't drawn yet: right after it has)
      else if (news) emit('show', clone(shown.v));
    } else if (n < shown.n || by < mine) sayShow();   // (it hasn't heard this one's)
  }

  // ---------------------------------------------------------- live.scroll
  // A list or a long text that scrolls: its place, as a share of how far it goes, from the device where a hand, a wheel, or a
  // key moved it. Only what someone did goes over, so a place set here from there is never sent back.
  var scrolls = {}, handAt = -1e9, scrollOn = false;
  function placeOf(el) { var h = el.scrollHeight - el.clientHeight, w = el.scrollWidth - el.clientWidth, r = function (v) { return Math.round(v * 1e4) / 1e4; }; return { y: h > 1 ? r(el.scrollTop / h) : 0, x: w > 1 ? r(Math.abs(el.scrollLeft) / w) : 0 }; }
  function putScroll(s) {
    var el = s.el(), p = s.there;
    if (!el || !p) return;
    s.putAt = Date.now();
    el.scrollTop = p.y * (el.scrollHeight - el.clientHeight); el.scrollLeft = p.x * (el.scrollWidth - el.clientWidth);
  }
  function putScrolls() { Object.keys(scrolls).forEach(function (k) { if (Date.now() - scrolls[k].heardAt < 2000) putScroll(scrolls[k]); }); }
  function heardScroll(m) {
    var s = hasOwn(scrolls, m.k) ? scrolls[m.k] : null;
    if (!s || Date.now() - handAt < 700 || !(m.y >= 0 && m.y <= 1 && m.x >= 0 && m.x <= 1)) return;   // (someone scrolls here: theirs stays)
    s.there = { y: m.y, x: m.x }; s.heardAt = Date.now(); putScroll(s);
  }
  function watchScrolls() {
    if (scrollOn) return;
    scrollOn = true;
    ['wheel', 'pointerdown', 'pointermove', 'touchmove', 'keydown'].forEach(function (t) { addEventListener(t, function (e) { if (t !== 'pointermove' || e.buttons) handAt = Date.now(); }, { capture: true, passive: true }); });
    addEventListener('scroll', function (e) {
      if (!Board21.live.on) return;
      Object.keys(scrolls).forEach(function (k) {
        var s = scrolls[k], now = Date.now();
        // (a flick goes on after the hand has gone: as long as it keeps moving, it's still theirs)
        if (e.target !== s.el() || now - s.putAt < 250 || (now - handAt > 400 && now - s.saidAt > 200)) return;
        s.there = null; s.saidAt = now;
        var say = function (fast) { var el = s.el(); if (el) { var p = placeOf(el); post('twin', { m: { b21: 'scroll', k: k, y: p.y, x: p.x }, fast: fast }); } };
        if (now - s.sentAt > 30) { s.sentAt = now; say(true); }
        clearTimeout(s.t); s.t = setTimeout(function () { say(false); }, 120);
      });
    }, { capture: true, passive: true });
  }

  // ---------------------------------------------------------- messaging
  window.addEventListener('message', function (e) {
    if (!embedded || e.source !== window.parent || (targetOrigin !== '*' && e.origin !== targetOrigin)) return;   // (the board is on this site)
    var m = e.data;
    if (!m || m.b21 !== PROTOCOL || typeof m.type !== 'string') return;
    switch (m.type) {
      case 'init':
        if (context) return; // already initialised (or already fell back to standalone)
        context = m.context;
        context.standalone = false;
        context.data = takeImages(context.data); context.config = takeImages(context.config);
        if (context.schedule) context.schedule = takeImages(context.schedule);
        takeLanguage(context);
        applyTheme(context.theme, context.palette);
        boardMotion = context.lessMotion === true;   // (an older board sends none: the device's own setting)
        applyMotion();
        devReport(context.host === 'dev');
        takeEarly('data', 'save'); takeEarly('config', 'saveConfig');
        readyResolve(context);
        break;
      case 'ack': {
        var p = pending[m.reqId];
        if (!p) return;
        delete pending[m.reqId];
        if (m.ok) p.resolve(m.result); else p.reject(new Error(m.error || '21Board request failed'));
        break;
      }
      case 'data':
        if (m.n) newsSeen = m.n;
        m.data = takeImages(m.data);
        if (context) context.data = m.data;
        emit('data', clone(m.data), { reason: m.reason || 'remote' });
        setTimeout(putScrolls, 60); setTimeout(putScrolls, 350);   // (longer or shorter now: at the same place still)
        break;
      case 'config':
        if (m.n) newsSeen = m.n;
        m.config = takeImages(m.config);
        if (context) context.config = m.config;
        emit('config', clone(m.config), { reason: m.reason || 'remote' });
        break;
      // The board was locked or unlocked (Lock in the Widget Picker): context.locked, and the lock event.
      case 'lock':
        if (context) context.locked = !!m.locked;
        emit('lock', !!m.locked);
        break;
      // The window was pinned, unpinned, or shows another pin: context.pin is its pin's wid, or null. (No event.)
      case 'pin':
        if (context) context.pin = typeof m.pin === 'string' ? m.pin : null;
        break;
      case 'theme':
        if (context) { context.theme = m.theme; context.palette = m.palette; }
        applyTheme(m.theme, m.palette);
        emit('theme', m.theme, m.palette);
        break;
      // Reduce motion was turned on or off, or the device's own setting changed (see applyMotion).
      case 'motion':
        boardMotion = m.lessMotion === true;
        applyMotion();
        break;
      case 'window':
        if (context) context.window = m.info;
        emit('resize', m.info);
        break;
      // A corner or edge drag starts and ends: between them, 'resize' comes at every step.
      case 'resizestart': emit('resizestart', { edges: typeof m.edges === 'string' ? m.edges : '' }); break;   // (the edges being dragged: 'n', 'se', …)
      case 'resizeend': emit('resizeend'); break;
      case 'focus': if (context && context.window) context.window.focused = true; emit('focus'); break;
      case 'blur': if (context && context.window) context.window.focused = false; emit('blur'); break;
      case 'menu': {
        var item = findMenuItem(m.id);
        emit('menu', m.id, item || null);
        break;
      }
      case 'beforeclose': emit('beforeclose'); break;
      // A picture or a link pasted or dropped on the board, sent to the Player the board opened for it. (Held until the
      // widget listens: it may come before the widget's own script has run.)
      case 'file': {
        if (!m.file || typeof m.file.arrayBuffer !== 'function') break;
        var f = [m.file, { reason: m.reason === 'paste' ? 'paste' : 'drop' }];
        if ((listeners.file || []).length) emit('file', f[0], f[1]); else heldFiles.push(f);
        break;
      }
      // Text pasted on the board while this window was selected, which the board didn't open itself: a paste on the page,
      // as if pasted here. (Not passed back to the board if the widget doesn't take it.)
      case 'paste': {
        if (typeof m.text !== 'string' || !m.text || typeof DataTransfer !== 'function') break;
        try {
          var dt = new DataTransfer();
          dt.setData('text/plain', m.text);
          var pe = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
          boardPaste = true;
          (document.body || document.documentElement).dispatchEvent(pe);
        } catch (err) { /* (a browser that can't make one) */ } finally { boardPaste = false; }
        break;
      }
      // The Timers and Task Timers on the page, for the built-in Traffic Light and Clock:
      // [{ id, endsAt, remaining, warnMs }].
      case 'timers':
        if (context) context.timers = m.timers;
        emit('timers', clone(m.timers));
        break;
      // The schedule the built-in To Do can follow: { items: [{ name, emoji, card? }], done }, a Task Timer's activities
      // and how many have ended, or null. context.schedule has it from the start.
      case 'schedule':
        m.schedule = takeImages(m.schedule);
        if (context) context.schedule = m.schedule;
        emit('schedule', clone(m.schedule));
        break;
      // Board Sync's ring device, for the built-in Timer and Task Timer: { device, smartboard }, this device's key and the
      // smartboard's in the folder (either null). context.ring has it from the start.
      case 'ring':
        if (context) context.ring = m.ring && typeof m.ring === 'object' ? m.ring : null;
        emit('ring', clone(context ? context.ring : null));
        break;
      // Live sync: another device shows this board too, or none does any more (Board21.live).
      case 'live':
        if (context) context.live = m.live && typeof m.live === 'object' ? m.live : null;
        askShow();
        emit('live', Board21.live.on);
        break;
      case 'twin':
        if (m.m && m.m.b21 === 'show') heardShow(m.m);
        else if (m.m && m.m.b21 === 'scroll') heardScroll(m.m);
        else if (m.m && m.m.b21 === 'sound') emit('sound', String(m.m.name), m.m.arg);   // (tapped there, and the sound is here)
        else emit('twin', m.m);
        break;
      case 'livefile': emit('livefile', { key: m.k, state: m.state, got: m.got, size: m.size }); break;   // (the built-in Player's)
    }
  });

  // ------------------------------------------------- errors, for the dev window
  // In the dev window the widget runs a frame deeper than the AI tool's preview, so its errors would be out
  // of the tool's sight. Inside 21Board they're kept from the start and sent once the board says it's the
  // dev window (init context.host 'dev'); otherwise they're dropped.
  var devLogs = [], devOn = null, origConsole = {}, sdkConsole = {};
  function devText(args) {
    return Array.prototype.map.call(args, function (a) {
      if (a instanceof Error) return a.stack && a.stack.indexOf(a.message) >= 0 ? a.stack : a.name + ': ' + a.message + (a.stack ? '\n' + a.stack : '');
      if (typeof a === 'string') return a;
      try { return JSON.stringify(a); } catch (e) { return String(a); }
    }).join(' ').slice(0, 4000);
  }
  function devLog(level, args) {
    if (devOn === false) return;
    var entry = { level: level, text: devText(args) };
    if (devOn) post('devLog', entry); else if (devLogs.length < 50) devLogs.push(entry);
  }
  function devReport(on) {
    devOn = !!on;
    if (devOn) devLogs.forEach(function (l) { post('devLog', l); });
    else Object.keys(origConsole).forEach(function (k) { if (console[k] === sdkConsole[k]) console[k] = origConsole[k]; });   // (unless the widget wrapped it since)
    devLogs = [];
  }
  if (role === 'board') {
    window.addEventListener('error', function (e) {
      devLog('error', [e.error instanceof Error ? e.error : e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
    });
    window.addEventListener('unhandledrejection', function (e) { devLog('error', ['Unhandled promise rejection:', e.reason]); });
    ['error', 'warn'].forEach(function (k) {
      var orig = origConsole[k] = console[k];
      console[k] = sdkConsole[k] = function () { devLog(k, arguments); return orig.apply(console, arguments); };
    });
  }

  // ------------------------------------------------------------ dev window
  // Not inside 21Board: keep the rest of this page as text (document.write of an unclosed <plaintext>, before
  // any of the widget's own code runs), then let sdk/board21-dev.js run the real board around it. Needs this
  // script to be the first script in <head>, loaded normally (not async, defer or module).
  var devBase = me && me.src ? me.src.replace(/[?#].*$/, '').replace(/sdk\/board21(\.min)?\.js$/, '') : '';
  function startDev() {
    if (!me || !me.src || devBase === me.src.replace(/[?#].*$/, '') || me.async || me.defer || me.type === 'module') return 'not-loadable';
    if (document.readyState !== 'loading' || me.parentNode !== document.head || document.body) return 'not-first';
    var attrs = Array.prototype.map.call(document.documentElement.attributes, function (a) {
      return ' ' + a.name + '="' + a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"';
    }).join('');
    var head = document.head.innerHTML;
    var dt = document.doctype;   // kept as it is (none = quirks mode, as on the board)
    var doctype = dt ? '<!DOCTYPE ' + dt.name + (dt.publicId ? ' PUBLIC "' + dt.publicId + '"' : '') + (dt.systemId ? (dt.publicId ? '' : ' SYSTEM') + ' "' + dt.systemId + '"' : '') + '>\n' : '';
    try { document.write('<plaintext hidden style="display:none">'); } catch (e) { return 'no-write'; }
    document.addEventListener('DOMContentLoaded', function () {
      var pt = document.querySelector('plaintext');
      var src = doctype + '<html' + attrs + '>\n<head>' + head + (pt ? pt.textContent : '');
      if (pt) pt.parentNode.removeChild(pt);
      var dev = window.__board21Dev = { src: src, base: devBase, sdkUrl: me.src, hostUrl: location.href };
      var done = false;
      var fail = function (why) {
        if (done) return; done = true;
        console.warn('21Board SDK: the dev window could not start (' + why + '). Showing the widget on its own.');
        showBare(dev, why);
      };
      var t = setTimeout(function () { fail('timed out loading ' + devBase + 'sdk/board21-dev.js'); }, 8000);
      var s = document.createElement('script');
      s.charset = 'utf-8';   // the preview's page may not say how it's encoded
      s.src = devBase + 'sdk/board21-dev.js';
      s.onload = function () {
        clearTimeout(t);
        if (done) return;
        if (!window.Board21Dev) { fail('sdk/board21-dev.js did not load'); return; }
        done = true;
        try { window.Board21Dev.start(dev); } catch (err) { console.error(err); done = false; fail(err.message); }
      };
      s.onerror = function () { clearTimeout(t); fail('could not load ' + s.src); };
      document.head.appendChild(s);
    });
    return 'ok';
  }
  // Rewrite this page with the widget on its own (standalone), with a note at the top.
  function showBare(dev, why) {
    window.name = 'b21-bare';
    window.__board21DevNote = why || '';
    document.open();
    document.write(dev.src);
    document.close();
  }
  var devNote = '';
  if (role === 'dev') {
    var started = startDev();
    if (started === 'ok') return;   // the dev window takes over the page; this copy of the SDK is done
    role = 'bare';
    devNote = started === 'not-first'
      ? 'To try this widget in a 21Board window, make the SDK the first script in <head>.'
      : started === 'not-loadable' ? 'To try this widget in a 21Board window, load the SDK with a plain <script src="\u2026/sdk/board21.js">. No async, defer, or module.' : '';
  } else if (role === 'bare' && window.__board21DevNote !== undefined) {
    devNote = window.__board21DevNote ? 'The 21Board dev window could not start: ' + window.__board21DevNote : '';
  }
  // (Only now: the dev window copies <html>'s attributes as they were. On its own after all, the address decides.)
  if (role === 'bare') language = Words.langFromHash(location.hash);
  markLanguage();
  // data-t words go in as the parser adds each element, before the page paints, so the English never shows while a slow
  // script holds back DOMContentLoaded. Then one pass over the whole page, and the watch stops.
  if (document.readyState === 'loading') {
    var parsing = window.MutationObserver ? new MutationObserver(function (records) {
      records.forEach(function (rec) {
        var host = rec.target.nodeType === 1 && rec.target.closest ? rec.target.closest('[data-t]') : null;   // (text added to one)
        if (host) applyWords(host);
        for (var i = 0; i < rec.addedNodes.length; i++) if (rec.addedNodes[i].nodeType === 1) applyWords(rec.addedNodes[i]);
      });
    }) : null;
    if (parsing) parsing.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { if (parsing) parsing.disconnect(); applyWords(document); });
  } else applyWords(document);
  // A small note at the top of a standalone page saying why it isn't in a 21Board window.
  function showDevNote() {
    if (!document.body || !devNote) return;
    var bar = document.createElement('div');
    bar.setAttribute('data-b21-note', '');
    bar.setAttribute('data-b21-chrome', '');
    bar.style.cssText = 'position:fixed;left:6px;top:6px;z-index:2147483647;max-width:calc(100% - 120px);display:flex;gap:8px;align-items:center;' +
      'padding:6px 8px 6px 12px;border-radius:10px;background:#1f2937;color:#fff;font:12.5px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    var txt = document.createElement('span');
    txt.textContent = devNote;
    bar.appendChild(txt);
    var btn = function (label, fn) {
      var b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'font:inherit;font-weight:600;color:#93c5fd;background:none;border:0;padding:2px 4px;cursor:pointer;white-space:nowrap';
      b.onclick = fn; bar.appendChild(b);
    };
    btn('\u2715', function () { bar.remove(); });
    document.body.appendChild(bar);
  }
  if (role === 'bare') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showDevNote); else showDevNote();
  }

  if (embedded) {
    // Avoid a flash of the wrong theme: peek at the host synchronously when same-origin. Calm from the start too: a
    // frame that can't reach the board's page (an uploaded file's) has a name that ends in ';calm' while it's on.
    boardMotion = /;calm$/.test(window.name || '');
    try {
      var host = window.parent.__board21Host;
      if (host && host.theme) applyTheme(host.theme, host.palette);
      if (host) boardMotion = host.lessMotion === true;
    } catch (e) { /* cross-origin host: wait for init */ }
    applyMotion();

    post('hello', { sdkVersion: SDK_VERSION, protocol: PROTOCOL });
    // Tapping anywhere in the widget brings its window to the front. Escape closes the board's menus. Any key or turn of
    // the wheel, at most once in 30 seconds each, tells the board someone is there: an urgent update waits for 10 minutes
    // with no touch, key, or wheel.
    var keyAt = 0, wheelAt = 0;
    window.addEventListener('pointerdown', function () { post('activate'); }, true);
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !emojiLayer) post('key', { key: 'Escape' });
      else if (Date.now() - keyAt > 30000) { keyAt = Date.now(); post('key', {}); }
    }, true);
    window.addEventListener('wheel', function () { if (Date.now() - wheelAt > 30000) { wheelAt = Date.now(); post('key', {}); } }, { capture: true, passive: true });
    // No browser menu on a right-click or a long press, as on the board. Links and text boxes keep it, even inside a web
    // component. So does Developer mode, for Inspect. A widget can still listen for 'contextmenu' to show a menu of its
    // own.
    document.addEventListener('contextmenu', function (e) {
      var path = e.composedPath ? e.composedPath() : [e.target], t = path[0];
      if ((context && context.devMode) || (t && t.nodeType === 1 && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search|url|email|tel|number|password)$/.test(t.type)))) || path.some(function (n) { return n.nodeType === 1 && n.matches('a[href]'); })) return;
      e.preventDefault();
    });
    // A paste or a drop of files that the widget didn't take (preventDefault() on the document or an element) goes to the
    // board, which opens the pictures in new Players. So does a paste of one link (no spaces): the board opens a
    // Player for a video's or a deck's. A paste in a text field is the field's. A dropped file never opens in place of the
    // widget.
    var filesOf = function (dt) { var out = []; for (var i = 0; dt && dt.files && i < dt.files.length && i < 100; i++) out.push(dt.files[i]); return out; };   // (the board opens 10 and asks for the rest again)
    var hasFiles = function (dt) { return !!dt && Array.prototype.indexOf.call(dt.types || [], 'Files') >= 0; };
    var typing = function (el) { return !!el && el.nodeType === 1 && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)); };
    window.addEventListener('paste', function (e) {
      if (boardPaste || e.defaultPrevented || typing(e.target) || typing(document.activeElement)) return;
      var files = filesOf(e.clipboardData), text = files.length || !e.clipboardData ? '' : String(e.clipboardData.getData('text/plain') || '').trim();
      if (files.length) post('paste', { files: files });
      else if (text && text.length <= 2000 && !/\s/.test(text)) post('paste', { files: [], text: text });
    });
    window.addEventListener('dragover', function (e) { if (!e.defaultPrevented && hasFiles(e.dataTransfer)) e.preventDefault(); });
    window.addEventListener('drop', function (e) {
      if (e.defaultPrevented || !hasFiles(e.dataTransfer)) return;
      e.preventDefault();
      var files = filesOf(e.dataTransfer);
      if (files.length) post('drop', { files: files });
    });
    // The board answers every frame it makes, however slow its start, so the widget waits for it. Run on its own here, it
    // would show empty, and what's typed next would never reach the board. A page another site frames has no board to
    // wait for: it runs on its own.
    if (!boardNear()) setTimeout(function () { if (!context) startStandalone(); }, 4000);
  } else {
    applyMotion();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startStandalone);
    else startStandalone();
  }

  // ---------------------------------------------------------- the teacher's own images
  // A pick can be one of the teacher's own images: 'img:' and 24 hex digits, the start of the SHA-256 of its bytes. A
  // widget saves that where it saves an emoji. This carries the bytes: content or config that holds one is saved with a
  // top-level field, b21pics: { "<24 hex>": "data:image/webp;base64,…" }, each image it names once, in order. The field
  // comes off again before the widget sees what was saved. So an export, a template, a pin, Board history, Board Sync,
  // and another teacher's board all have every image a window shows. Only an object can carry them.
  var IMAGE_RE = /^img:[0-9a-f]{24}$/, IMAGE_SRC = /^data:image\/(png|jpeg|gif|webp|avif);base64,/, IMAGE_MAX = 4e6;
  var images = {}, anyImage = false;   // (by its 24 digits: the ones this window's content, picks, and schedule brought)
  function isPlain(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function learnImage(id, src) {
    if (!/^[0-9a-f]{24}$/.test(id) || typeof src !== 'string' || src.length > IMAGE_MAX || !IMAGE_SRC.test(src.slice(0, 40))) return;
    images[id] = src; anyImage = true;
  }
  function takeImages(v) {
    if (!isPlain(v) || !hasOwn(v, 'b21pics')) return v;
    if (isPlain(v.b21pics)) Object.keys(v.b21pics).forEach(function (id) { learnImage(id, v.b21pics[id]); });
    var out = Object.assign({}, v);
    delete out.b21pics;
    return out;
  }
  // (v is JSON already. Found with indexOf: content can hold a PDF of several million characters.)
  function withImages(v) {
    if (!anyImage || !isPlain(v)) return v;
    var s = JSON.stringify(v), i = -1, ids = [];
    while ((i = s.indexOf('"img:', i + 1)) >= 0) {
      var id = s.substr(i + 1, 28);
      if (s.charAt(i + 29) === '"' && IMAGE_RE.test(id) && images[id = id.slice(4)] && ids.indexOf(id) < 0) ids.push(id);
    }
    if (!ids.length) return v;
    var out = Object.assign({}, v), pics = out.b21pics = {};
    ids.sort().forEach(function (id) { pics[id] = images[id]; });
    return out;
  }
  function imageOf(v) { return typeof v === 'string' && IMAGE_RE.test(v) ? images[v.slice(4)] || '' : ''; }
  // An image takes an emoji's room: a square 1.1 of the letters' size, as big as 🟥 is drawn, on a line 1 high, in its
  // own shape inside it.
  var IMAGE_CSS = 'position:static;display:inline-block;box-sizing:border-box;width:1.1em;height:1.1em;max-width:none;max-height:none;min-width:0;margin:-.05em 0;padding:0;border:0;border-radius:0;vertical-align:-.13em;object-fit:contain;pointer-events:none;-webkit-user-drag:none';
  function drawEmoji(el, value) {
    var src = imageOf(value), one = el.childNodes.length === 1 && el.firstChild.nodeType === 1 && el.firstChild.hasAttribute('data-b21-img') ? el.firstChild : null;
    if (!src) {
      var text = value == null ? '' : IMAGE_RE.test(value) ? '\uD83D\uDDBC\uFE0F' : String(value);   // (🖼️: an image that isn't here)
      if (one || el.textContent !== text) el.textContent = text;
      return;
    }
    if (!one) {
      one = document.createElement('img');
      one.alt = ''; one.draggable = false; one.decoding = 'sync';
      one.setAttribute('data-b21-img', '');
      one.style.cssText = IMAGE_CSS;
      el.textContent = '';
      el.appendChild(one);
    }
    if (one.getAttribute('src') !== src) one.src = src;
  }

  // ---------------------------------------------------------- the Symbol Picker
  // Board21.pickEmoji() and Board21.suggestEmoji(): one picker for every widget (docs/WIDGET-SDK.md, "Emoji"). Its code
  // and data are sdk/emoji/, loaded the first time a picker opens or a name is matched. Inside 21Board the board draws
  // it as a sheet beside the window (init context.emojiSheet), and this asks it to. Anywhere else, and with an older
  // board, this draws the same picker in the page, at a size that keeps its emoji 48 px or more on the screen. Its words
  // are the common words b21.emoji.*, in the window's language. It never opens while the board is locked. Words to
  // start the search with (options.search, such as a row's name) go to either picker; an older board ignores them. The
  // teacher's own images are the board's: its sheet has them, and this one doesn't. A name typed is matched to one only
  // for 21Board's own widgets (context.myImages): the board does it, and gives back that image alone.
  var emojiBase = /sdk\/board21(\.min)?\.js$/.test(sdkFile) ? sdkFile.replace(/board21(\.min)?\.js$/, '') + 'emoji/' : '';
  // Board21.pdf(): sdk/pdf.mjs, beside this file, loaded on first use (a promise of its reader, kept).
  var pdfBase = /sdk\/board21(\.min)?\.js$/.test(sdkFile) ? sdkFile.replace(/board21(\.min)?\.js$/, '') : '';
  var pdfReader = null, pdfTries = 0;   // (a browser keeps a module that failed to load, by its address: each try after asks with a new one)
  var emojiScript = null, emojiLayer = null, emojiAsk = null, emojiSeq = 0;
  // Whether the last press came from the keyboard. The picker shows the keyboard's ring only then, or after a key in it.
  var emojiKeys = false;
  window.addEventListener('keydown', function () { emojiKeys = true; }, true);
  window.addEventListener('pointerdown', function () { emojiKeys = false; }, true);
  function loadEmoji() {
    if (window.Board21Emoji) return Promise.resolve(window.Board21Emoji);
    if (emojiScript) return emojiScript;
    emojiScript = new Promise(function (resolve, reject) {
      if (!emojiBase) { reject(new Error('21Board: the Symbol Picker is next to sdk/board21.js, in sdk/emoji/.')); return; }
      var s = document.createElement('script');
      s.charset = 'utf-8';
      s.src = emojiBase + 'picker.js';
      s.onload = function () { if (window.Board21Emoji) resolve(window.Board21Emoji); else reject(new Error('21Board: sdk/emoji/picker.js did not load.')); };
      s.onerror = function () { reject(new Error('21Board: could not load ' + s.src)); };
      (document.head || document.documentElement).appendChild(s);
    });
    emojiScript.catch(function () { emojiScript = null; });
    return emojiScript;
  }
  // The picker's words in the window's language, without b21.emoji.: a text, or a plural row's forms.
  function emojiWords() {
    var out = {};
    Object.keys(COMMON_WORDS.window).forEach(function (k) {
      if (!/^b21\.emoji\./.test(k)) return;
      var row = COMMON_WORDS.window[k], v = language === PSEUDO ? Words.pseudo(row) : row[language];
      out[k.slice(10)] = blank(v) ? row.en : v;
    });
    ['cancel', 'done'].forEach(function (k) { out[k] = book.t('b21.' + k); });
    return out;
  }
  // In the page: the whole page, as a panel, when the page is less than half again the picker's own size (the board's
  // sheet's, 520 × 600). In a 21Board app it starts below the app's name tab, where one sits over the widget's top edge. On a
  // bigger page, that size, centered over the widget, with the widget faded behind it. A tap outside closes it. Resolves
  // with { emoji, focus }.
  function pickInPage(value, title, search) {
    var ask = ++emojiSeq;
    if (emojiLayer) emojiLayer.close(null, 'outside');
    return loadEmoji().then(function (E) {
      if (ask !== emojiSeq) return { emoji: null, focus: false };   // (asked again while it loaded: that one opens)
      if (emojiLayer) emojiLayer.close(null, 'outside');
      return new Promise(function (resolve) {
        var zoom = (context && context.window && context.window.zoom) || 1;
        var tab = context && context.window && context.window.tab > 0 ? Math.min(2000, Number(context.window.tab)) : 0;
        var z = Math.max(0.8, 0.8 / zoom), M = 8, top = tab;   // (an app's name tab, where it reaches in)
        var host = document.createElement('div');
        host.setAttribute('data-b21-emoji', '');
        host.setAttribute('data-b21-chrome', '');
        host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;margin:0;padding:0;border:0;' +
          'background:rgba(255,255,255,.85);background:color-mix(in srgb, var(--b21-bg, #fff) 85%, transparent)';
        var shadow = host.attachShadow({ mode: 'open' });
        var box = document.createElement('div');
        shadow.appendChild(box);
        var place = function () {
          var vw = window.innerWidth, vh = window.innerHeight;
          if (vw < 1.5 * 520 * z || vh < 1.5 * 600 * z) {
            box.className = top ? 'b21ep-fill b21ep-below' : 'b21ep-fill';
            box.style.cssText = 'position:absolute;zoom:' + z + ';left:0;top:' + top / z + 'px;width:' + vw / z + 'px;height:' + (vh - top) / z + 'px';
          } else {
            var w = Math.min(520, (vw - 2 * M) / z), h = Math.min(600, (vh - 2 * M) / z);
            box.className = '';
            box.style.cssText = 'position:absolute;zoom:' + z + ';width:' + w + 'px;height:' + h + 'px;left:' + (vw / z - w) / 2 + 'px;top:' + (vh / z - h) / 2 + 'px';
          }
          if (handle && handle.fit) handle.fit();
        };
        var handle = null;
        place();
        (document.body || document.documentElement).appendChild(host);
        var done = function (ch, how) {
          window.removeEventListener('resize', place);
          if (host.parentNode) host.parentNode.removeChild(host);
          emojiLayer = null;
          resolve({ emoji: ch, focus: how !== 'outside' });
        };
        handle = E.open({ mount: box, kind: 'page', lang: language, locale: currentLocale(), words: emojiWords(), value: value, title: title, search: search, image: imageOf, keyboard: emojiKeys, calm: lessLive(), done: done });
        place();
        window.addEventListener('resize', place);
        host.addEventListener('pointerdown', function (e) { if (e.composedPath && e.composedPath()[0] === host) handle.close(null, 'outside'); });
        emojiLayer = handle;
      });
    }, function (err) { console.warn(err.message); return { emoji: null, focus: true }; });
  }
  // On the board: its sheet. No time limit: the teacher may take a while. The board answers { emoji, focus }.
  function pickOnBoard(value, title, search, file) {
    return new Promise(function (resolve) {
      var id = ++reqSeq;
      if (emojiAsk) emojiAsk.resolve({ emoji: null, focus: false });
      emojiAsk = { id: id, resolve: resolve };
      pending[id] = {
        resolve: function (r) { if (emojiAsk && emojiAsk.id === id) emojiAsk = null; resolve(r && typeof r === 'object' ? withPick(r) : { emoji: null, focus: false }); },
        reject: function () { if (emojiAsk && emojiAsk.id === id) emojiAsk = null; resolve({ emoji: null, focus: false }); }
      };
      post('emoji', { reqId: id, value: value, pic: imageOf(value), title: title, search: search, file: file, language: language, locale: currentLocale(), words: emojiWords(), keyboard: emojiKeys });
    });
  }
  // The board's answer: an image comes with its bytes.
  function withPick(r) { if (typeof r.emoji === 'string' && IMAGE_RE.test(r.emoji)) learnImage(r.emoji.slice(4), r.pic); return r; }
  // The emoji itself, never longer than one emoji can be, or an image. (A keycap, such as 1️⃣, is a digit and U+20E3.)
  var EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
  function emojiOrNull(v) { return typeof v === 'string' && v.length <= 32 && (IMAGE_RE.test(v) || EMOJI_RE.test(v)) ? v : null; }

  // ---------------------------------------------------------- public API
  function windowOp(op, args) {
    return readyPromise.then(function () { post('window', { op: op, args: args || [] }); });
  }

  var Board21 = {
    version: SDK_VERSION,

    /** Resolves with the launch context once 21Board has introduced itself. */
    ready: function () { return readyPromise; },

    /** The launch context (null until ready). */
    get context() { return context; },

    /** true when running inside 21Board, false when standalone. */
    get embedded() { return !!context && !standalone; },

    /** 'light' or 'dark'. */
    get theme() { return context ? context.theme : 'light'; },

    /** true while Reduce motion is on in 21Board, or the device asks for less motion: skip moving effects. */
    get lessMotion() { return lessLive(); },

    /** Subscribe: 'data', 'config', 'theme', 'motion' (Board21.lessMotion changed), 'resize', 'resizestart', 'resizeend', 'focus', 'blur', 'menu', 'beforeclose', 'lock' (the board locked or unlocked), 'file' (the Player's), 'timers' (the Traffic Light's and the Clock's), 'schedule' (To Do's), 'ring' (the Timer's and the Task Timer's), 'live', 'twin', 'show', and 'sound' (Board21.live). Returns an unsubscribe function. */
    on: function (event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      if (event === 'file' && heldFiles.length) {
        var held = heldFiles.splice(0);
        setTimeout(function () { held.forEach(function (f) { emit('file', f[0], f[1]); }); }, 0);
      }
      return function () { Board21.off(event, fn); };
    },
    off: function (event, fn) {
      listeners[event] = (listeners[event] || []).filter(function (f) { return f !== fn; });
    },

    // ---- Content: this instance's saved state. NOT included in template exports.
    load: function () { return readyPromise.then(function () { return clone(context.data); }); },
    save: function (data) {
      var safe = takeImages(jsonSafe(data, 'save() data'));
      if (!context) return keepEarly('data', safe);
      context.data = safe;
      return quiet(request('save', { data: withImages(safe), seen: newsSeen }));
    },

    // ---- Config: this instance's preferences. Included in template exports.
    loadConfig: function () { return readyPromise.then(function () { return clone(context.config); }); },
    saveConfig: function (config) {
      var safe = takeImages(jsonSafe(config, 'saveConfig() config'));
      if (!context) return keepEarly('config', safe);
      context.config = safe;
      return quiet(request('saveConfig', { config: withImages(safe), seen: newsSeen }));
    },

    /**
     * Call editing(true) when an edit interface opens (a list of names, a card's words, a sheet of settings), before its
     * first save, and editing(false) when it's done, after its last. With Live sync, the other device shows the window
     * as it was until then. Save as you go: the board keeps everything here. Not for taps, or for typing that is the
     * widget's point, such as a note.
     */
    editing: function (on) {
      if (!!on === isEditing) return;
      isEditing = !!on;
      readyPromise.then(function () { post('editing', { on: !!on }); });
    },

    // ---- Live sync: the same window on the teacher's other device (docs/WIDGET-SDK.md, "Two devices at once").
    // What you save goes over by itself. This is for what you never save, such as where a video is. Nothing here is kept.
    live: {
      /** true while another live device shows this board. The 'live' event says when it changes, and once more when this
       *  device's tab comes back to the front. */
      get on() { return !!(context && context.live && context.live.on); },
      /** One of the two devices, the same one each time, for when nobody has touched either. */
      get lead() { return !!(context && context.live && context.live.lead); },
      /** Sends a value (what JSON takes, up to 20,000 characters) to the same window there, which gets it as the 'twin' event.
       *  opts.fast: for a value that the next one replaces, such as a place while something moves. It may get lost, so send the last one without it. */
      send: function (msg, opts) { if (context && context.live && !standalone) post('twin', { m: jsonSafe(msg, 'live.send() value'), fast: !!(opts && opts.fast) }); },
      /**
       * What the window shows that you never save, such as an open section or the day someone picked. Call it each time
       * you draw, with the whole value (what JSON takes), the first time with how the window starts. When someone changes
       * it on the other device, you get that value as the 'show' event: draw it. Calling it with what's already there does
       * nothing, so there's no loop. opts.fast: while something moves, such as a hand being dragged. The last one goes without it.
       */
      show: function (value, opts) {
        var v = jsonSafe(value === undefined ? null : value, 'live.show() value');
        if (!shown.told) {
          shown.told = true;
          if (shown.held) { shown.held = false; setTimeout(function () { emit('show', clone(shown.v)); }, 0); } else shown.v = v;
          askShow();
          return;
        }
        if (sameValue(v, shown.v) && !shown.fast) return;
        shown.fast = !!(opts && opts.fast);
        shown.v = v; shown.n++; shown.by = meLive();
        if (!Board21.live.on || (shown.fast && Date.now() - shown.at < 20)) return;   // (50 a second is plenty)
        shown.at = Date.now();
        sayShow(shown.fast);
      },
      /** A list or a long text that scrolls, el() its element now: both devices show the same place in it. name: which one it is. */
      scroll: function (name, el) { scrolls[String(name)] = { el: el, there: null, heardAt: -1e9, putAt: -1e9, saidAt: -1e9, sentAt: -1e9, t: 0 }; watchScrolls(); },
      /** Whether this device keeps its sound off, so a class hears one of the two: the one picked in Settings, or the
       *  smartboard, else the device where it was started (startedHere). For a sound both would make, such as in a show both
       *  play. */
      quiet: function (startedHere) {
        var l = context && context.live;
        if (!l || !l.on || l.sound === 'both') return false;
        return l.sound ? l.sound !== l.me : !startedHere;
      },
      /** A sound only a tap here would make. It plays where the sound is: here, on the other device, or on both. You get it
       *  as the 'sound' event, with the name and arg you gave. Play it there. */
      sound: function (name, arg) {
        var l = context && context.live, on = !!(l && l.on) && !standalone, s = on ? l.sound : null;
        if (on && s && s !== l.me) post('twin', { m: { b21: 'sound', name: String(name), arg: jsonSafe(arg === undefined ? null : arg, 'live.sound() arg') }, fast: false });
        if (!on || !s || s === l.me || s === 'both') emit('sound', String(name), arg === undefined ? null : arg);
      },
      /** Someone is typing in something the board can't see, such as a website: a page turned on the other device waits, for
       *  this many seconds from the last call (20, and 300 at most). 0: they're done. */
      typing: function (seconds) { if (context && context.live && !standalone) post('typing', { seconds: seconds === undefined ? 20 : Number(seconds) || 0 }); },
      /** The built-in Player's: asks the other device for a file it has, by its key. The answers come as 'livefile'. */
      file: function (key) { post('livefile', { k: String(key) }); }
    },

    // ---- Window control. Sizes are the content area (excluding the title bar), in CSS px.
    window: {
      /** opts.inPlace: the top-left corner stays exactly where it is, even over another window, up to the board's edges. */
      setSize: function (width, height, opts) { return windowOp('setSize', opts && opts.inPlace === true ? [width, height, { inPlace: true }] : [width, height]); },
      /** ratio: width / height, or null. opts.extra: a fixed height in CSS px added under the shape, such as a toolbar. */
      setAspectRatio: function (ratio, opts) {
        var extra = opts && typeof opts.extra === 'number' && opts.extra > 0 && isFinite(opts.extra) ? opts.extra : 0;
        return windowOp('setAspectRatio', extra ? [ratio || null, { extra: extra }] : [ratio || null]);
      },
      /** The bottom px of the window are a bar of your own controls: the board keeps its handles off it. 0: none. */
      setBottomBar: function (px) { return windowOp('setBottomBar', [typeof px === 'number' && px > 0 && isFinite(px) ? px : 0]); },
      setMinSize: function (width, height) { return windowOp('setMinSize', [width, height]); },
      setMaxSize: function (width, height) { return windowOp('setMaxSize', [width || null, height || null]); },
      setResizable: function (resizable) { return windowOp('setResizable', [resizable !== false]); },
      /** false while your widget needs drags itself (e.g. an editing view); true to let the window be dragged from inside. */
      setDragFromContent: function (on) { return windowOp('setDragFromContent', [on !== false]); },
      setTitle: function (subtitle) { return windowOp('setTitle', [subtitle == null ? '' : String(subtitle)]); },
      /** opts.tap: as when the window is tapped, closing an open menu too. For a tap the page can't see, in a website it shows. */
      focus: function (opts) { return windowOp('focus', opts && opts.tap === true ? [{ tap: true }] : []); },
      /**
       * Crop: while it's on, the window's edges and corners are black on a light board and white on a dark one, nothing
       * snaps, and each edge stops at the room given, in CSS px: how far out it can go from where it is.
       * { left, top, right, bottom }. Give it again after each drag. null ends it, and with nothing cropped the window
       * goes back as it was. opts.undo: the window goes back to its size and place from when Crop began. 'resizestart'
       * says which edges move.
       */
      setCropping: function (room, opts) { return windowOp('setCropping', [room || null, opts && opts.undo === true ? { undo: true } : null]); },
      maximize: function () { return windowOp('maximize'); },
      restore: function () { return windowOp('restore'); },
      close: function () { return windowOp('close'); },
      /** Pulse the title bar to get the teacher's attention (e.g. timer finished). */
      requestAttention: function () { return windowOp('attention'); },
      getInfo: function () { return request('getInfo', {}); }
    },

    // ---- Window menu: extra items shown above Reset / Close.
    menu: {
      /** items: [{ id, label, icon?: '<svg…>', checked?: bool, disabled?: bool, separator?: bool }
       *          | { heading: true, label }                                           (a small section label)
       *          | { label, swatches: [{ id, label, color: '#hex', background?: '#hex', checked?: bool }] }  (a row of colors)
       *          | { label, choices: [{ id, label, checked?: bool }] }  (a row of short choices, such as numbers: up to 12,
       *            each label up to 3 characters)
       *          | { id, label, value?, sub: [plain items, { separator: true }, { heading: true, label }] }]  (a row that opens a
       *            submenu beside the menu: up to 16 items, one level deep)
       *        Any plain item can have value: short muted text at its right, such as "Off".
       *        By default a choice keeps the menu open, so the teacher can make another: an on/off row (checked true or
       *        false), a row of swatches or choices. An action, and a row whose label ends in "…", close it. keepOpen: true
       *        or false on a row (a plain one, a row of swatches or choices, or a submenu's) says which, as the menus
       *        Sheet's Keeps menu open column does: false on a row it leaves blank. */
      set: function (items) {
        var keep = function (from, item) { if (typeof from.keepOpen === 'boolean') item.keepOpen = from.keepOpen; return item; };
        menuItems = (items || []).map(function (i) {
          i = i || {};
          if (i.heading) return { heading: true, label: String(i.label || '') };
          if (Array.isArray(i.swatches)) return keep(i, { id: String(i.id || ''), label: String(i.label || ''), swatches: i.swatches.map(function (s) {
            return { id: String(s.id || ''), label: String(s.label || ''), color: String(s.color || ''), background: s.background ? String(s.background) : undefined, checked: !!s.checked };
          }) });
          if (Array.isArray(i.choices)) return keep(i, { id: String(i.id || ''), label: String(i.label || ''), choices: i.choices.map(function (c) {
            c = c || {};
            return { id: String(c.id || ''), label: String(c.label == null ? '' : c.label), checked: !!c.checked };
          }) });
          var item = keep(i, { id: String(i.id || ''), label: String(i.label || ''), icon: i.icon || '', checked: i.checked == null ? undefined : !!i.checked, disabled: !!i.disabled, separator: !!i.separator });
          if (i.value != null && i.value !== '') item.value = String(i.value);
          // A submenu's items as they are (the board cuts to 16 and leaves out a nested one, swatches, and choices, marked as
          // sub; the dev window's Checks name them).
          if (Array.isArray(i.sub)) item.sub = i.sub.map(function (x) {
            x = x || {};
            if (x.separator) return { separator: true };
            if (x.heading) return { heading: true, label: String(x.label || '') };
            var o = keep(x, { id: String(x.id || ''), label: String(x.label || ''), checked: x.checked == null ? undefined : !!x.checked, disabled: !!x.disabled });
            if (x.value != null && x.value !== '') o.value = String(x.value);
            if (x.sub || Array.isArray(x.swatches) || Array.isArray(x.choices)) o.sub = true;
            return o;
          });
          return item;
        });
        return readyPromise.then(function () { post('menu', { items: menuItems }); renderStandaloneMenu(); });
      },
      clear: function () { return Board21.menu.set([]); }
    },

    // ---- PDFs (docs/WIDGET-SDK.md, "PDFs from a file").
    /** Resolves with 21Board's PDF reader, sdk/pdf.mjs: PDF.js set up once, safely. Loaded the first time it's asked
     *  for, from the SDK's own address. See sdk/pdf.mjs for what it has: supported, MAX_BYTES, read, open. */
    pdf: function () {
      if (!pdfReader) {
        pdfReader = pdfBase ? import(pdfBase + 'pdf.mjs' + (pdfTries ? '?try=' + pdfTries : '')).then(function (m) { return m.default; }) : Promise.reject(new Error('21Board: the PDF reader is next to sdk/board21.js, in sdk/pdf.mjs.'));
        pdfReader.catch(function () { pdfReader = null; pdfTries++; });
      }
      return pdfReader;
    },

    /** Show a short message from the board. */
    toast: function (text) {
      return readyPromise.then(function () {
        if (standalone) console.info('[21Board toast] ' + text); else post('toast', { text: String(text) });
      });
    },

    /** The built-in To Do's: a To Do that follows the Task Timer, the one on the page or a new one beside this window. */
    followTasks: function () { return readyPromise.then(function () { post('followTasks'); }); },

    // ---- Emoji (docs/WIDGET-SDK.md, "Emoji").
    /** Opens the Symbol Picker. options: { value: the emoji it has now, title: the picker's name for screen readers,
     *  search: words to start the search with, such as the name the teacher typed, file: an image to add, such as one
     *  pasted on your button (21Board's own widgets only) }. Resolves with the emoji picked, or one of the teacher's own
     *  images as a short string ('img:…'), or null when it's closed. Save it, and show it with drawEmoji(). The keyboard
     *  goes back where it was. */
    pickEmoji: function (options) {
      options = options || {};
      var value = emojiOrNull(options.value), title = options.title == null ? '' : String(options.title).slice(0, 80);
      var search = typeof options.search === 'string' ? options.search.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 80) : '';
      var from = document.activeElement;
      return readyPromise.then(function () {
        if (context && context.locked) return { emoji: null, focus: false };
        var file = context && context.myImages && typeof Blob !== 'undefined' && options.file instanceof Blob ? options.file : null;
        return !standalone && context && context.emojiSheet && context.host === 'board' ? pickOnBoard(value, title, search, file) : pickInPage(value, title, search);
      }).then(function (r) {
        if (r.focus && from && from !== document.body && from.isConnected && from.focus) { try { from.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
        return emojiOrNull(r.emoji);
      });
    },
    /** The emoji for a name a teacher types, such as "Story time" 📖, or null: whole words only, from 3 letters on, in the
     *  window's language and the School tab's class words in any language. In 21Board's own widgets, a teacher's own image
     *  comes first, when all of its name is in the text. */
    suggestEmoji: function (text) {
      text = String(text == null ? '' : text);
      var mine = context && context.myImages && !standalone && text.trim() ? request('emojiName', { text: text.slice(0, 400) }).then(function (r) { return r ? emojiOrNull(withPick(r).emoji) : null; }).catch(function () { return null; }) : Promise.resolve(null);
      return mine.then(function (image) {
        return image || loadEmoji().then(function (E) { return E.load().then(function () { return E.suggest(text, language); }); }).then(emojiOrNull, function () { return null; });
      });
    },
    /** Whether value is a pick: an emoji, or one of the teacher's own images. Check saved content with it. */
    isEmoji: function (value) { return emojiOrNull(value) !== null; },
    /** Shows a pick in el: the emoji as text, or the image, as big as the emoji would be. 🖼️ for an image that isn't here. */
    drawEmoji: function (el, value) { if (el && el.nodeType === 1) drawEmoji(el, value); },
    /** A pick as text, for a label or the title bar: the emoji itself, and '' for an image. */
    emojiText: function (value) { return value == null || IMAGE_RE.test(value) ? '' : String(value); },
    /** An image's data: URL, for a canvas or an SVG. '' for an emoji, and for an image that isn't here. */
    emojiImage: function (value) { return imageOf(value); },

    // ---- Words: your table, in English, Spanish, Russian, and Ukrainian (docs/WIDGET-SDK.md, "Languages").
    /** Adds your words table: { window, board, dynamic }. Call it before you show any words. */
    words: function (table) { book.add(table); },
    /** The words for key in the window's language. vars: { n } for a plural, and any {name} in the text. */
    t: function (key, vars) { return book.t(key, vars); },
    /** The words for key in English, the board's own language: menu rows, the title bar, and toasts. */
    ui: function (key, vars) { return book.ui(key, vars); },
    /** Puts data-t words in root, or the whole page: for markup added after the page loaded. */
    applyWords: function (root) { applyWords(root || document); },
    /** Dates in the window's language, and numbers always in English form. */
    format: {
      date: function (date, options, locale) { return Words.format.date(date, options, locale || currentLocale()); },
      number: function (n, options) { return Words.format.number(n, options); },
      list: function (items, type) { return Words.format.list(items, type, currentLocale()); },
      plural: function (n, locale) { return Words.format.plural(n, locale || currentLocale()); },
      dayPart: function (hour, locale) { return Words.format.dayPart(hour, locale || currentLocale()); },
      capital: function (text, locale) { return Words.format.capital(text, locale || currentLocale()); }
    },
    /** The window's language: 'en', 'es', 'ru', or 'uk' ('qps', the pseudo language, for developers). */
    get language() { return language; },
    /** The locale for dates, such as 'es-US'. */
    get locale() { return currentLocale(); },
    /** The board's own language and locale. */
    get uiLanguage() { return 'en'; },
    get uiLocale() { return 'en-US'; },
    languages: Object.freeze(LANGS.slice()),
    languageNames: Object.freeze(JSON.parse(JSON.stringify(NAMES)))
  };

  Object.defineProperty(Board21, 'page', { value: document.documentElement });
  // For tests: the keys this page looked up with no row or no words in its language, and the pseudo language's check.
  Object.defineProperty(Board21, '__words', { value: function () { return book.report(); } });
  Object.defineProperty(Board21, '__audit', { value: audit });
  window.Board21 = Board21;
})();
