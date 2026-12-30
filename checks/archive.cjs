'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {entries,read}=require('../tools/project.cjs');
const ctx=vm.createContext({setTimeout,clearTimeout});
for(const name of entries['companion.html'].slice(0,-1))new vm.Script(read(name),{filename:name}).runInContext(ctx);
const A=vm.runInContext('Apt',ctx);
const key='miki.home.life.v1', prefs='miki.home.v1';
const memory=new Map();
let failOn;
const local={
  getItem:k=>memory.get(k)??null,
  setItem(k,v){if(k===failOn)throw Error('quota');memory.set(k,v)},
  removeItem:k=>memory.delete(k)
};
const home={v:1,seed:1066,traces:{version:1,items:{tea:{where:'guest',left:38,value:.5}},stamp:Date.now()},
  memories:{best:27,volume:1,spread:5,finished:false,programme:'',seconds:12,
    photo:{at:30000,offset:540,sky:[.2,.1,0,.2,.5]},outings:[[31000,'shiba',90,1,1,41]],pinnedTrips:['shiba']}};
local.setItem(key,JSON.stringify(home));
local.setItem(prefs,JSON.stringify({duration:240,daily:{hair:'bun'},sound:{volume:13}}));
local.setItem('unrelated','stay');
const old=A.createHomeStore(local),a=A.archives(local);
const file=a.current(),text=JSON.stringify(file);
assert.equal(file.preferences.daily.hair,'bun');
assert.equal(file.preferences.duration,240);
assert.equal(file.preferences.sound.volume,13);
assert.ok(!text.includes('unrelated'));
assert.equal(a.previous(),null);
assert.equal(JSON.stringify(a.validate(text).life.memories),JSON.stringify(home.memories));
for(const bad of ['{','null','[]','{"v":1,"seed":-1}',text.replace('"version":1','"version":2'),
    text.replace('"shiba"','"missing"'),text.replace('0.5]}','1.3]}'),text.replace('"best":27','"best":"bad"'),
    text.replace('"seed":1066','"seed":1066,"__proto__":{}'),'x'.repeat(65537)]){
  const before=JSON.stringify([...memory]);
  assert.throws(()=>a.restore(bad),/存档/);
  assert.equal(JSON.stringify([...memory]),before);
}
file.life.memories.best=57;
file.preferences.duration=60;
const newer=JSON.stringify(file);
for(failOn of [prefs,key]){
  const before=JSON.stringify([...memory]);
  assert.throws(()=>a.restore(newer),/存储/);
  assert.equal(JSON.stringify([...memory]),before);
}
failOn=null;
a.restore(newer);
assert.equal(a.current().life.memories.best,57);
assert.equal(a.previous().life.memories.best,27);
old.section('memories').best=101;old.changed();old.flush();
assert(!old.available);
assert.equal(a.current().life.memories.best,57);
const live=A.createHomeStore(local);
live.section('memories').best=65;live.changed();live.flush();
assert.equal(a.current().life.memories.best,65);
a.restore(JSON.stringify(a.previous()));
assert.equal(a.current().life.memories.best,27);
assert.equal(a.current().preferences.duration,240);
a.restore(JSON.stringify({v:1,seed:34,traces:{},memories:{}}));
assert.equal(a.current().life.seed,34);
assert.equal(a.current().preferences.duration,240);
a.forgetUndo();
assert.equal(a.previous(),null);
assert.equal(local.getItem('unrelated'),'stay');
console.log('Export, validation, v1, quota rollback, same-seed stale window, undo and preferences passed.');
