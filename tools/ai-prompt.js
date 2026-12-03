#!/usr/bin/env node
/*
 * Writes docs/21Board-AI-prompt.md, the full prompt alone, from docs/AI-PROMPT.md. Teachers download it and attach it
 * to a new chat in an AI tool, so the tool reads only the prompt: no how-to, and no short prompt. Never edit it by hand:
 * change the full prompt in docs/AI-PROMPT.md and run this again.
 *
 *   node tools/ai-prompt.js           writes the file
 *   node tools/ai-prompt.js --check   writes nothing: exit 1 when the file isn't the full prompt
 *
 * Required as a module (tests/suites/board.js), it writes nothing. No dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'docs', 'AI-PROMPT.md'), OUT = path.join(ROOT, 'docs', '21Board-AI-prompt.md');

// The full prompt: the ````markdown block under "## The full prompt", without its fence.
function fullPrompt(md = fs.readFileSync(SRC, 'utf8')) {
  const m = /\n## The full prompt\n[\s\S]*?\n````markdown\n([\s\S]*?)\n````\n/.exec(md);
  if (!m) throw new Error('docs/AI-PROMPT.md has no ````markdown block under "## The full prompt"');
  return m[1] + '\n';
}
const current = () => (fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '');

module.exports = { fullPrompt, current, OUT };

if (require.main === module) {
  const want = fullPrompt();
  if (process.argv.includes('--check')) {
    if (current() === want) process.exit(0);
    console.error('docs/21Board-AI-prompt.md isn’t the full prompt in docs/AI-PROMPT.md. Run node tools/ai-prompt.js.');
    process.exit(1);
  }
  fs.writeFileSync(OUT, want);
  console.log(`Wrote docs/21Board-AI-prompt.md, ${want.split('\n').length - 1} lines.`);
}
