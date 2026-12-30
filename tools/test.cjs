'use strict';
// Test files deliberately run in separate Node processes. Several suites use
// different versions of the shared household fixture or mutate the clock.
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {root, modelRoot} = require('./project.cjs');
require('./entries.cjs')();
require('./assets.cjs')(modelRoot);
const all = fs.readdirSync(path.join(root, 'checks')).filter(f => f.endsWith('.cjs'));
const select = process.argv.slice(2);
const todo = select.length ? select.map(s => s.replace(/(\.cjs)?$/, '.cjs')) : all;
for (const file of todo) if (!all.includes(file)) throw Error('Unknown test: ' + file);
const total = todo.length, failures = [];
async function run() {
  while (todo.length) {
    const file = todo.shift(), start = Date.now();
    const p = spawn(process.execPath, [path.join(root, 'checks', file)], {cwd:root, windowsHide:true});
    let log = '';
    for (const pipe of [p.stdout,p.stderr]) {
      pipe.setEncoding('utf8');
      pipe.on('data', chunk => log += chunk);
    }
    const status = await new Promise((resolve,reject) => p.once('error',reject).once('close',resolve));
    const ok = status === 0;
    if (!ok) failures.push(file);
    console.log(ok ? 'PASS' : 'FAIL', file, ((Date.now()-start)/1000).toFixed(1)+'s',
      ok ? log.trim().split('\n').pop() : '\n'+log);
  }
}
Promise.all([run(),run()]).then(()=>{
  console.log((total-failures.length) + '/' + total + ' suites passed.');
  if (failures.length) {
    console.error('Failed:', failures.join(', '));
    process.exitCode = 1;
  }
});
