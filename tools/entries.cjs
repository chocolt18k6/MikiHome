'use strict';
const fs = require('node:fs');
const path = require('node:path');
const project = require('./project.cjs');
const {root, entries, read, moduleFile, worker} = project;
function update(file, pattern, block, write) {
  const old = read(file);
  if (!pattern.test(old)) throw Error('Missing build markers in ' + file);
  const next = old.replace(pattern, () => block);
  if (old === next) return;
  if (!write) throw Error('Outdated ' + file + '. Run npm run sync.');
  fs.writeFileSync(path.join(root, file), next);
}
function sync(write = false) {
  for (const [page, modules] of Object.entries(entries)) {
    const lines = modules.map(name => '  <script src="' + name + '"></script>');
    update(page, /  <!-- scripts -->[\s\S]+?  <!-- end scripts -->/,
      ['  <!-- scripts -->', ...lines, '  <!-- end scripts -->'].join('\n'), write);
  }
  const file = moduleFile('travel-worker');
  const imports = worker.map(id => "  '" + path.posix.relative(path.posix.dirname(file), id) + "'");
  update(file, /importScripts\([\s\S]*?\);/, 'importScripts(\n' + imports.join(',\n') + '\n);', write);
}
if (require.main === module) sync(process.argv.includes('--write'));
module.exports = sync;
