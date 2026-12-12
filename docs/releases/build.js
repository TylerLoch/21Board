// Builds index.html, the "21Board releases" page, from template.html and releases.json.
//
//   node build.js
//
// releases.json is one array in release order, oldest first: { "v": version, "s": summary, "k": kind }.
// kind is new, better, fix, or behind (nothing teachers see; shown in grey). Add each release at the end, then build
// and publish index.html to its link (README.md here).
const fs = require('fs'), path = require('path');
const dir = __dirname;
const list = JSON.parse(fs.readFileSync(path.join(dir, 'releases.json'), 'utf8'));
const kinds = new Set(['new', 'better', 'fix', 'behind']), seen = new Set(), problems = [];
list.forEach((r, i) => {
  if (!/^\d{4}\.\d{2}\.\d{2}-\d+$/.test(r.v || '')) problems.push(`${i}: bad version ${r.v}`);
  if (seen.has(r.v)) problems.push(`${i}: ${r.v} twice`);
  seen.add(r.v);
  if (!r.s || /[.]$/.test(r.s.trim())) problems.push(`${r.v}: summary missing or ends with a period`);
  if (!kinds.has(r.k)) problems.push(`${r.v}: kind ${r.k}`);
});
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
const data = '[\n' + list.slice().reverse().map(r => JSON.stringify({ v: r.v, s: r.s, k: r.k }).replace(/</g, '\\u003c')).join(',\n') + '\n]';
const html = fs.readFileSync(path.join(dir, 'template.html'), 'utf8').replace('/*DATA*/', () => data);
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log(`index.html: ${list.length} releases, newest ${list[list.length - 1].v}`);
