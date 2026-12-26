#!/usr/bin/env node
/*
 * Builds the Symbol Picker's data, sdk/emoji/ (docs/WIDGET-SDK.md, "Emoji"):
 *
 *   node tools/emoji.js <folder>    builds every file from emojibase-data, unpacked in <folder>, and the School tab
 *   node tools/emoji.js --school    writes only school.json, after an edit to tools/emoji-school.js
 *   node tools/emoji.js --check     checks the files: school.json matches tools/emoji-school.js, every School picture is
 *                                   in emoji.json, each words file has a name for every emoji, and none of the 14 left
 *                                   out is there (the tests run this)
 *
 * <folder> holds the emojibase-data npm package, version 18.0.0 (MIT), as `npm pack emojibase-data@18.0.0` and tar give
 * it: <folder>/package/en/data.json and the rest. Download it into a scratch folder outside the repo; it is never
 * committed. Its names and search words are Unicode CLDR's (Unicode License v3). Both licenses are in
 * sdk/emoji/LICENSE.txt.
 *
 * What it writes:
 *   emoji.json      { source, emoji: [[emoji, version, tab, tones?, tonedVersion?], …], tones: { emoji: [5 forms] } }
 *                   tab: 1 Faces, 2 Nature, 3 Food, 4 Places, 5 Play, 6 Objects, 7 Symbols (0, School, is school.json).
 *                   tones: 1 when a skin tone goes after each person or hand in it, 2 when tones lists its five forms.
 *                   tonedVersion: the Emoji version of its toned forms, when newer than its own.
 *                   The picker shows only the yellow ones, so it reads none of the tone fields today.
 *   words-<lang>.json   en, es (Mexico), ru, and uk: [[name, [search words]], …], one for each emoji, in the same order.
 *   school.json     tools/emoji-school.js as JSON.
 * Left out for a K-8 board: the rude hand, cigarettes, nine drinks, the 18+ sign, a slot machine, and a biting lip. Words
 * like sexy and drunk find nothing. Russian names get ё where children's text has it.
 *
 * No dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'sdk', 'emoji');
const LANGS = ['en', 'es', 'ru', 'uk'];
const SOURCE = { en: 'en', es: 'es-mx', ru: 'ru', uk: 'uk' };
const VERSION = '18.0.0';   // emojibase-data's: a newer one is a new release of the picker, checked by hand
const SECTIONS = ['subjects', 'supplies', 'routines', 'feelings', 'food', 'play', 'places', 'people'];
// The 14 left out, by emojibase hexcode.
const LEFT_OUT = ['1F595', '1F6AC', '1F37A', '1F37B', '1F377', '1F378', '1F379', '1F943', '1F37E', '1F942', '1F376', '1F51E', '1F3B0', '1FAE6'];
const LEFT_OUT_EMOJI = LEFT_OUT.map(h => String.fromCodePoint(...h.split('-').map(x => parseInt(x, 16))));
// Search words a child shouldn't find things by on the class screen.
const NO_TAGS = new Set(['sexy', 'sex', 'drunk', 'intoxicated', 'tipsy', 'sexo', 'borracho', 'borracha', 'ebrio', 'ebria', 'секс', 'сексуальный',
  'сексуально', 'пьяный', 'пьяная', 'окосел', 'сексуальний', 'п’яний', "п'яний", 'пʼяний']);
// emojibase's groups → the picker's tabs (2, skin tones and hair, is never shown on its own).
const TAB = { 0: 1, 1: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 7 };
const MB = /\p{Emoji_Modifier_Base}/u, TONES = ['\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];

// A skin tone after each person or hand (the picker does the same, so most emoji need no list of forms).
function tone(ch, t) {
  const cps = Array.from(ch);
  let out = '';
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    if (c === '️' && i > 0 && MB.test(cps[i - 1])) continue;
    out += c;
    if (MB.test(c)) out += TONES[t - 1];
  }
  return out;
}

// Russian names with ё, as docs/GLOSSARY.md asks for children's text. Whole words only.
const L = '[а-яёА-ЯЁ]';
const YO = [
  [/желт(ый|ая|ое|ые|ого|ой|ым|ую|ых|ыми|ом)/, 'жёлт'], [/черн(ый|ая|ое|ые|ого|ой|ым|ую|ых|ыми|ом)/, 'чёрн'],
  [/зелен(ый|ая|ое|ые|ого|ой|ым|ую|ых|ыми|ом)/, 'зелён'], [/темн(ый|ая|ое|ые|ого|ой|ым|ую|ых|ыми|ом|о)/, 'тёмн'],
  [/легк(ий|ая|ое|ие|ого|ой|им|их)/, 'лёгк'], [/весел(ый|ая|ое|ые|ого|ой|ым|ую|ых)/, 'весёл'],
  [/учен(ый|ая|ые|ого|ой|ым)/, 'учён'], [/ребен(ок|ка|ком|ку)/, 'ребён'], [/звездн(ый|ая|ое|ые|ого|ой)/, 'звёздн'],
  [/звездочк(а|и|у|ой)/, 'звёздочк'], [/елк(а|и|у|ой)/, 'ёлк'], [/елочн(ый|ая|ое|ые|ого|ой)/, 'ёлочн'], [/елочк(а|и|у)/, 'ёлочк'],
  [/еж()/, 'ёж'], [/ежик()/, 'ёжик'], [/щетк(а|и|у|ой)/, 'щётк'], [/самолет()/, 'самолёт'], [/вертолет()/, 'вертолёт'],
  [/костер()/, 'костёр'], [/шатер()/, 'шатёр'], [/ковер()/, 'ковёр'], [/кошелек()/, 'кошелёк'], [/котенок()/, 'котёнок'],
  [/утенок()/, 'утёнок'], [/цыпленок()/, 'цыплёнок'], [/желудь()/, 'жёлудь'], [/береза()/, 'берёза'], [/актер()/, 'актёр'],
  [/белье()/, 'бельё'], [/свекла()/, 'свёкла'], [/тетя()/, 'тётя'], [/перышко()/, 'пёрышко'], [/огонек()/, 'огонёк'],
  [/пес()/, 'пёс'], [/песик()/, 'пёсик'], [/слезы()/, 'слёзы'], [/мед()/, 'мёд'], [/лед()/, 'лёд'], [/терк(а|и)/, 'тёрк'],
  [/четырехлистн(ый|ик|ого)/, 'четырёхлистн'], [/трех()/, 'трёх'], [/пчелы()/, 'пчёлы'], [/шофер()/, 'шофёр'],
  [/идет()/, 'идёт'], [/смеется()/, 'смеётся'], [/мерзнет()/, 'мёрзнет'], [/взлет()/, 'взлёт'], [/поет()/, 'поёт'], [/пьет()/, 'пьёт'],
  [/все( равно| хорошо)/, 'всё'], [/чертен(ок|ка)/, 'чертён'], [/слез()/, 'слёз'], [/звезды()/, 'звёзды'], [/орел()/, 'орёл'],
  [/осел()/, 'осёл'], [/четк(и|ами)/, 'чётк'], [/шестерен(ка|ки)/, 'шестерён'], [/серфинг(истка|ист|)/, 'сёрфинг'],
  [/блестк(и|а)/, 'блёстк'], [/отвертк(а|и)/, 'отвёртк'], [/влюблен(ный|ная|ное|ные)/, 'влюблён'],
  [/объединен(ные|ных|ный|ная)/, 'объединён'], [/соединен(ные|ных|ный|ная)/, 'соединён'], [/пронзен(ное|ный|ная)/, 'пронзён'],
  [/наклонен(ная|ный|ное)/, 'наклонён'], [/запрещен()/, 'запрещён'], [/печен(ый|ая|ое|ые)/, 'печён'],
  [/перечеркнут(ый|ая|ое|ые)/, 'перечёркнут'], [/свернут(ый|ая|ое|ые)/, 'свёрнут'], [/скрещен(ные|ный|ная|ное)/, 'скрещён'],
  [/жонглер()/, 'жонглёр'], [/лепешк(а|и)/, 'лепёшк'], [/матрешк(а|и)/, 'матрёшк'], [/кинопленк(а|и)/, 'киноплёнк'],
  [/полчетвертого()/, 'полчетвёртого'], [/дождем()/, 'дождём'], [/боксерск(ая|ий|ое|ие)/, 'боксёрск'], [/счеты()/, 'счёты'],
  [/вперед()/, 'вперёд'], [/острием()/, 'остриём'], [/подсчет()/, 'подсчёт']
].map(([re, to]) => [new RegExp(`(?<!${L})${re.source}(?!${L})`, 'giu'), to]);
const yo = s => YO.reduce((t, [re, to]) => t.replace(re, (m, end) => {
  const out = to + (end || '');
  return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
}), s);
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
// CLDR's Russian and Ukrainian names for a person facing right lost a word: "человек идёт: , направленные вправо". Their
// search words lose the stray "," and "профіль:" its colon.
const FACING = { ru: [/: , направленные вправо$/, ', лицом вправо'], uk: [/: правий профіль:$/, ', обличчям праворуч'] };
const facingTag = t => (t === ',' ? '' : t.replace(/:$/, ''));

// One JSON value per line inside the top list, so a change shows as a line in git.
const lines = list => '[\n' + list.map(x => JSON.stringify(x)).join(',\n') + '\n]';

// school.json's text, from tools/emoji-school.js or from its exports, s. tools/words.js --apply passes s.
function schoolJSON(s) {
  if (!s) {
    delete require.cache[require.resolve('./emoji-school.js')];
    s = require('./emoji-school.js');
  }
  const out = {};
  for (const k of SECTIONS) out[k] = s[k];
  out.names = s.names;
  out.extra = s.extra;
  return '{\n' + Object.keys(out).map(k => JSON.stringify(k) + ': ' + (Array.isArray(out[k]) ? lines(out[k]) : JSON.stringify(out[k], null, 1).replace(/\n\s*/g, ' '))).join(',\n') + '\n}\n';
}

function build(folder) {
  const P = path.join(folder, 'package');
  const pkg = JSON.parse(fs.readFileSync(path.join(P, 'package.json'), 'utf8'));
  if (pkg.name !== 'emojibase-data' || pkg.version !== VERSION) throw new Error(`${P} isn’t emojibase-data ${VERSION}.`);
  const data = {};
  for (const l of LANGS) data[l] = new Map(JSON.parse(fs.readFileSync(path.join(P, SOURCE[l], 'data.json'), 'utf8')).map(e => [e.hexcode, e]));
  const en = JSON.parse(fs.readFileSync(path.join(P, 'en', 'data.json'), 'utf8'));
  const list = [], tones = {}, words = { en: [], es: [], ru: [], uk: [] };
  for (const e of en) {
    if (e.group == null || e.group === 2 || LEFT_OUT.includes(e.hexcode)) continue;
    const row = [e.emoji, e.version, TAB[e.group]];
    if (e.skins) {
      const want = t => e.skins.find(k => k.tone === t || (Array.isArray(k.tone) && k.tone.every(x => x === t)));
      const all = [1, 2, 3, 4, 5].map(want);
      let s = 0;
      if (all.every((w, i) => w && tone(e.emoji, i + 1) === w.emoji)) s = 1;
      else if (all.every(Boolean)) { s = 2; tones[e.emoji] = all.map(w => w.emoji); }
      // (The toned forms can be newer than the emoji itself: 👯 is Emoji 0.6, 👯🏾 is Emoji 17.)
      if (s) { row.push(s); const v = Math.max(...all.map(w => w.version)); if (v > e.version) row.push(v); }
    }
    list.push(row);
    for (const l of LANGS) {
      const x = data[l].get(e.hexcode) || e;
      let name = clean(x.label).replace(/^⊛\s*/, '');
      const facing = !!FACING[l] && FACING[l][0].test(name);
      if (facing) name = name.replace(...FACING[l]);
      if (l === 'ru') name = yo(name);
      const tags = [...new Set((x.tags || []).map(clean).map(t => (facing ? facingTag(t) : t)).map(t => (l === 'ru' ? yo(t) : t)))]
        .filter(t => t && t.toLowerCase() !== name.toLowerCase() && !NO_TAGS.has(t.toLowerCase()));
      words[l].push([name, tags]);
    }
  }
  fs.mkdirSync(OUT, { recursive: true });
  const write = (f, text) => { fs.writeFileSync(path.join(OUT, f), text); console.log(`wrote sdk/emoji/${f} (${Math.round(Buffer.byteLength(text) / 1024)} KB)`); };
  write('emoji.json', '{\n"source": ' + JSON.stringify(`emojibase-data ${pkg.version}`) + ',\n"emoji": ' + lines(list) + ',\n"tones": ' + JSON.stringify(tones) + '\n}\n');
  for (const l of LANGS) write(`words-${l}.json`, lines(words[l]) + '\n');
  write('school.json', schoolJSON());
}

// Returns the problems with the files as they are (none: []).
function check() {
  const out = [];
  const read = f => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch (e) { out.push(`sdk/emoji/${f} can’t be read: ${e.message}`); return null; } };
  let cur = '';
  try { cur = fs.readFileSync(path.join(OUT, 'school.json'), 'utf8'); } catch (e) { /* (said below) */ }
  if (cur !== schoolJSON()) out.push('sdk/emoji/school.json doesn’t match tools/emoji-school.js. Run node tools/emoji.js --school.');
  const emoji = read('emoji.json'), school = read('school.json');
  if (!emoji || !Array.isArray(emoji.emoji)) return out.concat(emoji ? ['sdk/emoji/emoji.json has no list of emoji.'] : []);
  const have = new Set(emoji.emoji.map(r => r[0]));
  for (const ch of LEFT_OUT_EMOJI) if (have.has(ch) || have.has(ch + '️')) out.push(`sdk/emoji/emoji.json has ${ch}, one of the 14 left out.`);
  if (school) for (const k of SECTIONS.concat('extra')) for (const r of school[k] || []) if (!have.has(r[0])) out.push(`School’s ${r[0]} (${k}) isn’t in sdk/emoji/emoji.json.`);
  for (const l of LANGS) {
    const w = read(`words-${l}.json`);
    if (w && (!Array.isArray(w) || w.length !== emoji.emoji.length || w.some(x => !Array.isArray(x) || typeof x[0] !== 'string' || !x[0] || !Array.isArray(x[1])))) {
      out.push(`sdk/emoji/words-${l}.json needs a name and a list of words for each of the ${emoji.emoji.length} emoji.`);
    }
  }
  return out;
}

module.exports = { check, LEFT_OUT_EMOJI, schoolJSON };

if (require.main === module) {
  const arg = process.argv[2];
  if (arg === '--check') {
    const p = check();
    for (const x of p) console.error(x);
    if (p.length) process.exit(1);
    console.log('sdk/emoji is up to date');
  } else if (arg === '--school') {
    fs.writeFileSync(path.join(OUT, 'school.json'), schoolJSON());
    console.log('wrote sdk/emoji/school.json');
  } else if (arg) {
    build(path.resolve(arg));
    const p = check();
    for (const x of p) console.error(x);
    if (p.length) process.exit(1);
  } else {
    console.error('Usage: node tools/emoji.js <folder with emojibase-data’s package/>, or node tools/emoji.js --check');
    process.exit(2);
  }
}
