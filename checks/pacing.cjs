'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {source}=require('../tools/project.cjs');
const A={};
for(const id of ['pacing','visibility','frame-meter','companion-runtime'])vm.runInNewContext(source(id),{Apt:A});
// Native and browser visibility signals can arrive separately or out of order.
{
  let native=false;
  const handlers={},changes=[];
  const doc={hidden:false,documentElement:{hasAttribute:()=>native},addEventListener:(e,f)=>handlers[e]=f};
  const state=A.visibilityFor(doc);
  const unsubscribe=state.subscribe(hidden=>changes.push(hidden));
  native=true;handlers['miki-visibility']();
  doc.hidden=true;handlers.visibilitychange();
  native=false;handlers['miki-visibility']();
  assert(state.hidden);
  doc.hidden=false;handlers.visibilitychange();
  unsubscribe();
  native=true;handlers['miki-visibility']();
  assert.deepEqual(changes,[true,false]);
}
for(const refresh of [30,50,60,75,90,120,144,165,240]){
  for(const fps of A.graphicsCaps){
    const pace=A.framePacing({fps});
    let seconds=0,frames=-1,maxGap=0;
    for(let i=0;i<=refresh*12;i++){
      const e=pace.allow(1000*i/refresh,60);
      if(e===null)continue;
      frames++;seconds+=e;maxGap=Math.max(maxGap,e);
    }
    const expected=Math.min(refresh,fps==='auto'?60:fps==='off'?Infinity:+fps);
    assert(Math.abs(frames-expected*12)<=1,[refresh,fps,frames,expected*12].join(' '));
    assert(Math.abs(seconds-12)<=1/expected+1e-7);
    assert(maxGap<=1/expected+1/refresh+.001);
    assert.equal(pace.profile.id,'ultra');
  }
}
// A 50 Hz panel with 0.15 ms clock jitter can sustain a frame every refresh.
// A clock / GPU mismatch should not force a lower resolution in that case.
{
  const stable=A.framePacing();
  let stamp=0;
  for(let i=0;i<250;i++){
    stable.observe(18);
    stable.allow(stamp+=20+(i%2?.15:-.15),60);
  }
  assert.equal(stable.profile.id,'ultra');
}
const p=A.framePacing();
let now=0;
function play(refresh,sec,cap=60){
  for(let i=0;i<refresh*sec;i++)p.allow(now+=1000/refresh,cap);
}
play(60,10,20);assert.equal(p.profile.id,'ultra');
play(12,6);assert.equal(p.profile.id,'eco');
play(60,36);assert.equal(p.profile.id,'ultra');
p.configure({quality:'standard',fps:'24'});play(10,10);assert.equal(p.profile.id,'standard');
p.reset();assert.equal(p.allow(now+100000),0);
assert.equal(A.graphicsPreferences({quality:34,fps:'bogus'}).fps,'auto');
const life={phase:'stay',age:10,scene:{pose:'view'},blackout:0};
const dry={rain:0,snow:0},snow={rain:0,snow:.5};
assert.equal(A.quietRate(life,dry,false),60);
assert.equal(A.quietRate(life,dry,true),30);
assert.equal(A.quietRate(life,snow,true),60);
assert.equal(A.quietRate(life,snow,true,true),30);
assert.equal(A.quietRate(life,snow,false,true),60);
life.scene.pose='sleep';assert.equal(A.quietRate(life,dry,true),20);
life.phase='walk';assert.equal(A.quietRate(life,dry,true),60);
assert.equal(A.quietRate(life,dry,true,true),30);
life.hidden=true;life.blackout=1;assert.equal(A.quietRate(life,snow,true),20);
assert.equal(A.graphicsPreferences({quality:'high'},true).quality,'ultra');
assert.equal(A.graphicsPreferences({quality:'high'}).quality,'high');
assert.equal(A.graphicsPreferences({quality:'ultra',fps:60}).fps,'60');
assert.deepEqual(Array.from(A.graphicsLevels,q=>[q.id,q.scale,q.samples,q.mirror]),[
  ['eco',.72,0,5],['standard',.88,2,4],['high',1,2,3],['ultra',1,4,3]]);
// A few slow frames on camera changes must not cause a cascade of resizes.
p.configure({});play(60,3);play(15,1);play(60,2);assert.equal(p.profile.id,'ultra');
play(28,4);assert.equal(p.profile.id,'high');
play(60,8);assert.equal(p.profile.id,'high');
play(60,10);assert.equal(p.profile.id,'ultra');
p.configure({quality:'ultra'});play(18,6);assert.equal(p.profile.id,'ultra');
p.configure({});
for(let i=0;i<125;i++)p.allow(now+=50,60,true);
assert.equal(p.profile.id,'ultra','Hold auto during the two-path comparison');
// An average close to 30 can still have a regular hitch every eighth frame.
p.configure({});
for(let i=0;i<100;i++)p.allow(now+=[50,1000/60,100/3,100/3,100/3,100/3,100/3,100/3][i%8],60);
assert.equal(p.profile.id,'high');
p.configure({});
for(let i=0;i<159;i++){
  p.observe(20);
  p.allow(now+=(i%5===0?100/3:1000/60),60);
}
assert.equal(p.profile.id,'high','Sustained GPU pressure while active');
p.configure({fps:30});
assert.equal(p.profile.id,'high','changing only the cap does not reset adaptive quality');
p.configure({fps:30});
for(let i=0;i<1000;i++){p.observe(24);p.allow(now+=1000/60,60)}
assert.equal(p.profile.id,'ultra','Do not chase an uncapped frame rate while capped');

// Test asynchronous GPU samples, loss/disjoint, absent extension and cleanup.
let t=0,allocated=0,active=null,supported=true,ready=false,disjoint=false;
const gl={
  getExtension:()=>supported?{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}:null,
  isContextLost:()=>false,getParameter:()=>disjoint,
  createQuery(){allocated++;return {}},deleteQuery(){allocated--},
  beginQuery(type,q){assert(!active);active=q},endQuery(){assert(active);active=null},
  QUERY_RESULT_AVAILABLE:4, QUERY_RESULT:5,
  getQueryParameter(q,k){if(k===4)return ready;assert(ready);return 2500000}
};
const m=A.frameMeter(gl,()=>t);
function step(m){
  m.begin(1/30);t+=1;m.mark('life');t+=2;m.mark('character');t+=1.5;m.mark('render');t+=.5;m.end();
}
for(let i=0;i<100;i++)step(m);
assert.equal(allocated,4);assert.equal(m.report().gpu,null);
ready=true;
for(let i=0;i<200;i++)step(m);
const d=m.report();
assert.equal(d.n,180);assert.equal(d.cpu,5);assert.equal(d.character,2);
assert.equal(d.gpu,2.5);assert(Math.abs(d.fps-30)<1e-8);
disjoint=true;step(m);assert.equal(m.report().gpu,null);m.clear();assert.equal(allocated,0);
// Out-of-order use of the monitor must not retag an old GPU measurement.
disjoint=false;ready=false;
const readings=[],timer=A.gpuTimer(gl,(ms,tag)=>readings.push([ms,tag]));
timer.begin();timer.end('previous');
assert.equal(timer.pending,1);
ready=true;timer.begin();timer.end('current');
assert.deepEqual(readings,[[2.5,'previous']]);
disjoint=true;timer.begin();timer.end('skipped');
assert.deepEqual(readings,[[2.5,'previous'],[null,undefined]]);
assert.equal(timer.pending,0);assert.equal(allocated,0);
disjoint=false;timer.begin();timer.clear();
assert.equal(allocated,0);assert.equal(active,null);
supported=false;const noGPU=A.frameMeter(gl,()=>t);step(noGPU);
assert.equal(noGPU.report().gpuSupported,false);assert.equal(noGPU.report().gpu,null);

// The frame cap must not change total progress or the maximum integration step.
for(const fps of ['24','30','60','120','off']){
  const pace=A.framePacing({fps});
  let moved=0,focus=0;
  const noop=()=>{};
  const frame=A.residentFrame({
    home:{life:{},advance:dt=>{assert(dt<=1/45+1e-9);moved+=dt;return 0},
      focus:{tick:(_,dt)=>focus+=dt}},
    free:{advance:noop},followRoom:noop,camera:noop,dress:noop,snapshots:{update:noop},
    memories:{update:noop},miki:{update:noop},time:{},audio:{update:noop},renderer:{render:noop}
  });
  for(let i=0;i<=1200;i++){
    const dt=pace.allow(i*1000/120);
    if(dt!==null)frame(dt,{view:noop,choices:{}});
  }
  assert(Math.abs(moved-10)<1e-7&&Math.abs(focus-10)<1e-7,fps);
}
console.log('54 refresh/cap combinations, two-way scaling, elapsed time, GPU sampling and fallback passed.');
