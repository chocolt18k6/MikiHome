'use strict';
// Exercise the same controller used by the app with a private, in-memory save.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {Apt:A,room,walk,time,poseFrame}=require('./companion.cjs');
const {source}=require('../tools/project.cjs');
for(const file of ['home-state','home-dressing','home-visits','home-continuity','home-continuity-items','chores',
  'home-housework','home-tidy-rig','home-tidy-items','destinations','home-outings','home-returns'])
  vm.runInNewContext(source(file),{Apt:A},{filename:file+'.js'});
const ids=Object.keys(A.posters),salt=1066,base='landscape';
let disk=JSON.stringify({v:1,seed:salt,traces:{},memories:{}});
function reload(){
  const host={setTimeout:()=>1,clearTimeout:()=>{}};
  const storage={getItem:()=>disk,setItem:(_,x)=>{disk=x}};
  A.homeStore=A.createHomeStore(storage,host);
  return A.household(room,walk,time,salt);
}
time.setWeather('sun');time.set(21234*1440+360);time.setDuration(60);
const home=reload(),{life,spots,paths}=home;
for(const p of Object.values(spots)){
  assert.ok(paths.plan(p,spots.gallery)&&paths.plan(spots.gallery,p),'gallery path from '+p.name);
}
const dt=1/30;
time.paused=true;life.debug=true;home.setTracePreview(true);
const untouched=disk;
home.preview('changePoster',false,ids[1]);
for(let i=0;i<101;i++)home.advance(dt);
const halfway=A.paperRoll(life).travel;
assert.ok(halfway>.4&&halfway<.6);
home.jump('deskChat');
assert.equal(A.paperRoll(life).from,base,'discard the half-drawn sheet on interruption');
let from=base;
for(const id of [...ids,base]){
  home.preview('changePoster',true,id);
  assert.equal(life.task.roll.from,from);
  assert.equal(life.task.roll.to,id);
  let previous=0,falls=0,moving=false,arrived=false;
  for(let i=0;i<520&&life.phase!=='placed';i++){
    home.advance(dt);
    if(life.phase!=='handling')continue;
    arrived=true;
    const {travel,drop}=A.paperRoll(life);
    assert.equal(life.traces.poster?.where||base,from,'do not save a half-turn');
    assert.ok(travel>=previous&&travel<=1);
    assert.ok(drop>=0&&drop<.227);
    if(drop>.04&&!moving)falls++;
    moving=drop>.04;previous=travel;
    if(id===ids[0]){
      poseFrame(dt);
      const models={};
      A.showRoller(life,(key,m)=>{models[key]=m.slice()},([x,y,z])=>{
        const m=A.rotation(0,x,z);m[13]=y;return m;
      });
      const {pullGrip:g,pullCord:c}=models;
      assert.ok(Math.abs(c[13]-(g[13]+.051))<1e-6);
      assert.ok(Math.abs(c[13]+c[5]-1.631)<1e-6);
    }
  }
  assert.ok(arrived&&previous===1&&life.phase==='placed');
  assert.equal(falls,2);
  assert.equal(A.paperRoll(life).from,id);
  from=id;
}
A.homeStore.flush();
assert.equal(untouched,disk,'preview touched the daily print');
life.debug=false;home.setTracePreview(false);home.jump();
assert.equal(A.paperRoll(life).from,base);

// Let the planner make real offers. Route and activity clocks advance even
// when not rendering. A return to the landscape must itself require a visit.
time.paused=false;
let previous=base,swaps=0,started=0,firstSave=null,enter=0,interrupted=null;
for(let i=0;i<36000*5;i++){
  time.advance(.1);home.advance(.1);
  const shown=life.traces.poster?.where||base;
  if(life.task?.roll&&!enter){
    assert.equal(life.task.roll.from,previous);
    assert.notEqual(life.task.roll.to,previous);
    assert.ok(life.minute>540&&life.minute<1240);
    enter=time.time;started++;
  }
  if(enter&&life.phase==='handling'&&firstSave&&!interrupted&&A.paperRoll(life).travel>.21){
    A.homeStore.flush();
    interrupted={snapshot:disk,expected:previous};
  }
  if(shown!==previous){
    assert.ok(enter&&time.time-enter>3.2,'print changed outside the roller action');
    A.homeStore.flush();
    const saved=JSON.parse(disk).traces.items.poster;
    assert.equal(saved.where,shown);
    assert.ok(saved.left>950);
    if(!firstSave)firstSave=disk;
    previous=shown;swaps++;enter=0;
  }
}
assert.ok(firstSave&&swaps>=2&&started>=swaps);
assert.ok(interrupted);
disk=interrupted.snapshot;
assert.equal(A.paperRoll(reload().life).from,interrupted.expected,'quit while pulling the cord');
const data=JSON.parse(firstSave);
const print=data.traces.items.poster.where;
disk=firstSave;
assert.equal(reload().life.traces.poster.where,print);
// Time away can make a print eligible, but must never take it off the wall.
data.traces.stamp=Date.now()-1000*3600*24*60;
disk=JSON.stringify(data);
const old=reload();
old.advance(.04);
assert.equal(old.life.traces.poster.where,print);
assert.equal(old.life.traces.poster.end,0);
data.traces.items.poster.where='unknown';
disk=JSON.stringify(data);
assert.equal(A.paperRoll(reload().life).from,base);
console.log(ids.length+' print changes, landscape, preview isolation, '+swaps+' scheduled visits and restarts passed.');
