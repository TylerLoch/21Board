// How many Carrots there are, for the Teacher Guide and What's New: the modes in widgets/carrots/list.js.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = () => {
  const box = {}; box.self = box;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'widgets', 'carrots', 'list.js'), 'utf8'), box);
  return box.CARROTS_LIST.MODES.length;
};
