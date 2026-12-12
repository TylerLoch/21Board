#!/usr/bin/env node
/*
 * The third-party files 21Board ships: each part's version, license, and source, and the SHA-256 of each file we keep
 * as it came.
 *
 *   node tools/vendor.js              lists them
 *   node tools/vendor.js --check      each problem, then a summary (exit 1 on any problem): a file kept as it came has
 *                                     changed or is gone, a file in their folders isn't listed, or a file that names a
 *                                     part's version, such as README.md, names another
 *   node tools/vendor.js --outdated   asks npm for the newest PDF.js and emojibase-data (exit 1 if one is newer, 2 if
 *                                     npm can't be reached)
 *
 * --check reads only this repo. tests/quick.js and the "Third-party files" suite run it. --outdated is the only one that
 * goes online, to registry.npmjs.org, and sends nothing but the two package names. docs/RELEASING.md, "Third-party
 * files", says what to do when it finds a newer one, and how to update. After an update, put the new version and
 * hashes here.
 *
 * A file with a hash is kept as it came, byte for byte. A file without one is made from the original by the tool named.
 * No dependencies.
 */
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const emojiVersion = () => (/^const VERSION = '([^']+)'/m.exec(read('tools/emoji.js')) || [])[1] || '?';

// Each part: its files as { file: [SHA-256, its path in the original] } or { file: [null, the tool that makes it] },
// and said: the files that name its version, with how they name it ({v} is the version).
const PARTS = [
  {
    name: 'PDF.js', version: '6.5.438', license: 'Apache License 2.0', npm: 'pdfjs-dist',
    source: 'https://www.npmjs.com/package/pdfjs-dist', notes: v => `https://github.com/mozilla/pdf.js/releases/tag/v${v}`,
    said: [['sdk/pdf.mjs', 'version {v}'], ['README.md', '*PDF.js* {v}']],
    files: {
      'sdk/pdfjs/pdf.min.mjs': ['3a88402882cfa3e7e72c2c9b5149f52f0f88baf1c5b62aa11a41abdbc2072440', 'build/pdf.min.mjs'],
      'sdk/pdfjs/pdf.worker.min.mjs': ['1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa', 'build/pdf.worker.min.mjs'],
      'sdk/pdfjs/LICENSE': ['0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594', 'LICENSE'],
      'sdk/pdfjs/wasm/jbig2.wasm': ['466f45c2a61a698152fb5400c27e56ff2ceb73dcb71fde3fc366a502308eaab0', 'wasm/jbig2.wasm'],
      'sdk/pdfjs/wasm/openjpeg.wasm': ['7ea4b2b04613370ad4e9c1162da750cc88b4b176eac0d0c164b3caff23fc0a46', 'wasm/openjpeg.wasm'],
      'sdk/pdfjs/wasm/qcms_bg.wasm': ['663d86126d5f5fcb1c61490f94353e2a8375660b8c5498ab3ebab5a34b08800e', 'wasm/qcms_bg.wasm'],
      'sdk/pdfjs/wasm/LICENSE_JBIG2': ['9e66b7f1b934a28b37f3bc4dac97915de1674271e79a0a88182a18ed9731b4d1', 'wasm/LICENSE_JBIG2'],
      'sdk/pdfjs/wasm/LICENSE_OPENJPEG': ['a6af136f3e15038a666b61f376612a07d9a4e48cb7c01adbf3e33b3f14ab49b6', 'wasm/LICENSE_OPENJPEG'],
      'sdk/pdfjs/wasm/LICENSE_QCMS': ['36d847ae882f6574ebc72f56a4f354e4f104fde4a584373496482e97d52d31bc', 'wasm/LICENSE_QCMS'],
      'sdk/pdfjs/wasm/LICENSE_PDFJS_JBIG2': ['aad3cce09842e00e9e11ad5e8fef8cc02fbc3a3768fe2f007443b9cee37aaee5', 'wasm/LICENSE_PDFJS_JBIG2'],
      'sdk/pdfjs/wasm/LICENSE_PDFJS_OPENJPEG': ['717fc62da03292dbb4dd0c8280bd4ce7bb8550dcf31d772bc93455fb50313425', 'wasm/LICENSE_PDFJS_OPENJPEG'],
      'sdk/pdfjs/wasm/LICENSE_PDFJS_QCMS': ['508a77d2e7b51d98adeed32648ad124b7b30241a8e70b2e72c99f92d8e5874d1', 'wasm/LICENSE_PDFJS_QCMS'],
      'sdk/pdfjs/iccs/CGATS001Compat-v2-micro.icc': ['73e1ba37d2bad5bab2a964f40a9eed96209666efc067c3322626214bbef234a0', 'iccs/CGATS001Compat-v2-micro.icc'],
      'sdk/pdfjs/iccs/LICENSE': ['286e4fd7b447330b2c88e23890e3cd0a9d38cb398d4a59cb247f578ccbda3213', 'iccs/LICENSE'],
    },
  },
  {
    name: 'emojibase-data', version: emojiVersion(), license: 'MIT, with Unicode CLDR’s names under the Unicode License v3',
    npm: 'emojibase-data', source: 'https://www.npmjs.com/package/emojibase-data',
    notes: () => 'https://github.com/milesj/emojibase/releases',
    said: [['README.md', '*emojibase-data* {v}'], ['sdk/emoji/LICENSE.txt', 'emojibase-data {v}']],
    files: Object.fromEntries(['emoji.json', 'words-en.json', 'words-es.json', 'words-ru.json', 'words-uk.json', 'LICENSE.txt']
      .map(f => ['sdk/emoji/' + f, [null, 'tools/emoji.js']])),
  },
  {
    name: 'Inter', version: '4.001', license: 'SIL Open Font License 1.1', source: 'https://github.com/google/fonts/tree/main/ofl/inter',
    said: [['README.md', '*Inter* {v}']],
    files: {
      'fonts/Inter-21Board.woff2': [null, 'tools/build-inter.py'],
      'fonts/Inter-OFL.txt': ['5b9321a4298cfeb6b34354164a1c3afc3db114569984c502b9b35d988fd58c57', 'OFL.txt'],
      'widgets/calculator/fonts/InterItalic-21Board.woff2': [null, 'tools/build-inter.py'],
      'widgets/calculator/fonts/Inter-OFL.txt': ['5b9321a4298cfeb6b34354164a1c3afc3db114569984c502b9b35d988fd58c57', 'OFL.txt'],
    },
  },
  {
    name: 'Crayon Libre', version: '1.05', license: 'CC0 1.0', source: 'https://ggbot.itch.io/crayon-libre-font',
    said: [['README.md', '*Crayon Libre* {v}']],
    files: {
      'widgets/notes/fonts/CrayonLibre-21Board.woff2': [null, 'tools/build-chalk-font.py'],
      'widgets/notes/fonts/CrayonLibre-LICENSE.txt': ['f4e7f373b9b996950337e8d41a4a2939c2d90b7725e9baf3d5084a22717ad328'],
    },
  },
  {
    name: 'Excalifont', version: '1.000', license: 'SIL Open Font License 1.1', source: 'https://plus.excalidraw.com/excalifont',
    said: [],
    files: {
      'widgets/notes/fonts/Excalifont-Regular.woff2': ['ee41ec4c06bfa0728665499de6f4b4019e7953119ab20b5aeb5917f1609c3b2a'],
      'widgets/notes/fonts/Excalifont-OFL.txt': ['862c615026e6b9396b8fe33f056b32243e2dc855cad648fb712c6e5e9cc83f58'],
    },
  },
];
// The folders that hold them. Every file there is a part's, or one of these of ours.
const FOLDERS = ['sdk/pdfjs', 'sdk/emoji', 'fonts', 'widgets/notes/fonts', 'widgets/calculator/fonts'];
const OURS = ['sdk/pdfjs/shims.mjs', 'sdk/pdfjs/worker.mjs', 'sdk/emoji/picker.js', 'sdk/emoji/school.json'];

const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const filesIn = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).filter(e => !e.name.startsWith('.'))
  .flatMap(e => e.isDirectory() ? filesIn(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);

function check() {
  const problems = [], listed = new Set(OURS);
  for (const p of PARTS) {
    for (const [file, [hash]] of Object.entries(p.files)) {
      listed.add(file);
      if (!fs.existsSync(path.join(ROOT, file))) problems.push(`${file} is missing.`);
      else if (hash && sha256(file) !== hash) problems.push(`${file} isn’t ${p.name} ${p.version}’s. Put back the original, or after an update, put its version and SHA-256 in tools/vendor.js: ${sha256(file)}`);
    }
    for (const [file, how] of p.said) {
      const want = how.replace('{v}', p.version);
      if (!read(file).includes(want)) problems.push(`${file} doesn’t say “${want}”.`);
    }
  }
  for (const dir of FOLDERS) for (const file of filesIn(dir)) if (!listed.has(file)) problems.push(`${file} isn’t listed. Add it to tools/vendor.js.`);
  for (const s of problems) console.log('  ' + s);
  const files = PARTS.reduce((n, p) => n + Object.keys(p.files).length, 0);
  console.log(problems.length ? `Third-party files: ${problems.length} problem${problems.length > 1 ? 's' : ''}.` : `Third-party files: ${PARTS.length} parts, ${files} files. No problems.`);
  return problems.length ? 1 : 0;
}

function list() {
  for (const p of PARTS) {
    console.log(`${p.name} ${p.version}, ${p.license}\n  ${p.source}`);
    for (const [file, [hash, from]] of Object.entries(p.files)) {
      const was = from ? `, ${p.npm ? p.npm + '/' : ''}${from}` : '';
      console.log(`  ${file.padEnd(50)} ${hash ? `as it came${was}\n    SHA-256 ${hash}` : `made by ${from}`}`);
    }
  }
  console.log(`Ours, in the same folders: ${OURS.join(', ')}`);
  return 0;
}

const newer = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

async function outdated() {
  const behind = [];
  for (const p of PARTS.filter(p => p.npm)) {
    let latest;
    try {
      const r = await fetch(`https://registry.npmjs.org/${p.npm}/latest`, { signal: AbortSignal.timeout(30e3) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      latest = (await r.json()).version;
    } catch (e) {
      console.error(`Couldn’t ask npm about ${p.npm}: ${e.message}`);
      return 2;
    }
    if (!newer(latest, p.version)) { console.log(`${p.name} ${p.version} is the newest.`); continue; }
    const say = `${p.name} ${latest} is out. We have ${p.version}. What changed: ${p.notes(latest)}`;
    console.log(say);
    behind.push(say);
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=${p.name} ${latest} is out::${say}`);
  }
  if (!behind.length) return 0;
  const next = 'Read what changed. A security fix ships in a small release. Other updates wait for the next full one. docs/RELEASING.md, “Third-party files”, has the steps.';
  console.log(next);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, behind.concat(next).map(s => s + '\n\n').join(''));
  return 1;
}

if (require.main === module) {
  const arg = process.argv[2];
  if (arg === '--check') process.exit(check());
  else if (arg === '--outdated') outdated().then(code => process.exit(code));
  else if (!arg) process.exit(list());
  else { console.error('Usage: node tools/vendor.js [--check | --outdated]'); process.exit(2); }
}
