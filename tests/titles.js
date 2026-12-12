// How typed words match a suite's title, for tests/run.js and tools/flakes.js. Titles use ’, “ ”, …, ×, and dashes.
// People type ', ", ..., x, and -. Each matches the other, in any case.
'use strict';
const norm = s => String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/×/g, 'x')
  .replace(/[–—−]/g, '-');
module.exports = { norm };
