'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {source}=require('../tools/project.cjs');
const ctx=vm.createContext({});
for(const name of ['geometry','room-visibility','render-path','frame-meter'])vm.runInContext(source(name),ctx,{filename:name});
const A=vm.runInContext('Apt',ctx);
const I=A.rotation(0),B=new A.Batch();
for(const [x,m] of [[0,1],[.35,3],[5,4],[6,32],[-5,1]]){
  for(let j=0;j<3;j++)B.vertex([x,.01*j,0],[1,0,0],0,m);
  const n=B.indices.length;B.indices.push(n,n+1,n+2)
}
const spans=A.roomBatches(B,1),main={},reflection={};
const first=spans(I,main);
assert.deepEqual([...first],[0,6,9,12]); // adjacent groups coalesce, moving pad kept
assert.equal(spans(I.slice(),main),first);
const mirror=I.slice();mirror[12]=-5;
assert.deepEqual([...spans(mirror,reflection)],[6,12]);
assert.equal(spans(I,main),first,'independent camera and mirror caches');
mirror[12]=5;
assert.deepEqual([...spans(mirror,reflection)],[9,15],'mutating a matrix must invalidate its cache');
const clip={limits:[-.05,.05,-1,1,-1,1]};
assert.deepEqual([...spans(I,main,clip)],[0,3,9,12]);
const pane=[[-.5,-.5,0],[.5,-.5,0],[-.5,.5,0],[.5,.5,0]];
const rect=A.glassRect(pane,I,400,240);
assert.deepEqual([rect.x,rect.y,rect.w,rect.h],[96,56,208,128]);
assert.equal(A.glassRect(pane,mirror,400,240),null);
assert.equal(A.glassRect(pane,I,8,8),null);
const projection=A.perspective(1,1,.036,34);
const crossing=[[-.5,-.15,-1],[.6,-.15,.25],[-.5,.15,-1],[.6,.15,.25]];
const near=A.glassRect(crossing,projection,512,512);
assert(!near||near.x+near.w===512,'retain glass through the near plane');
// For arbitrary rotated views, the four-tap reflection footprint must fit
// inside the padded bounds, even if some corners lie behind the eye.
const rnd=A.seed(42);
let checked=0;
for(let j=0;j<85;j++){
  const heading=(rnd()-.5)*2.8;
  const m=A.times(projection,A.rotation(heading,rnd()-.5,-.35,rnd()-.92));
  const box=A.glassRect(pane,m,613,321);
  if(!box)continue;
  for(let x=-.5;x<.51;x+=.04)for(let y=-.5;y<.51;y+=.04){
    const [a,b,c,d]=[0,1,2,3].map(i=>m[i]*x+m[i+4]*y+m[i+12]);
    if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))>d||d<=0)continue;
    const X=(a/d+1)*306.5,Y=(b/d+1)*160.5;
    assert(Math.max(0,X-2)>=box.x&&Math.min(613,X+2)<=box.x+box.w);
    assert(Math.max(0,Y-2)>=box.y&&Math.min(321,Y+2)<=box.y+box.h);
    checked++;
  }
}
assert(checked>1000);
{
  let live=0,ready=false,issued=0,visible=false;
  const gl={createQuery:()=>++live,deleteQuery:()=>live--,beginQuery:()=>issued++,endQuery(){},
    getQueryParameter:(_,name)=>name==='ready'?ready:visible,QUERY_RESULT_AVAILABLE:'ready'};
  const pane=A.paneOcclusion(gl),draw=()=>{};
  assert(!pane.test(1,draw));
  assert(!pane.test(1,draw));assert.equal(issued,1);
  ready=true;assert(pane.test(1,draw));assert.equal(live,0);
  assert(pane.test(1,draw));assert.equal(issued,1);
  assert(!pane.test(2,draw),'a changed camera must draw immediately');
  assert(!pane.test(3,draw));assert.equal(live,1);
  visible=true;assert(!pane.test(3,draw));assert.equal(live,0);
  pane.test(4,draw);pane.reset();assert.equal(live,0);
}
{
  const p=A.renderPath();p.timed=true;
  const run=(id,a,b)=>{
    for(let n=0;n<60;n++){
      const mode=p.select(id,true);
      if(p.ticket)p.sample(p.ticket,mode?b:a);
    }
    assert(!p.testing);
  };
  run('room',31,16);assert(p.depth);
  run('fast',4,5);assert(!p.depth);
  run('tie',13,12.8);assert(!p.depth);
  assert(p.select('room',true),'reuse decision on return');
  assert(!p.select(null,true),'never prewrite cutaway walls');
  for(let i=0;i<8;i++)p.select('old',true);
  const stale=p.ticket;
  for(let i=0;i<8;i++)p.select('new',true);
  for(let i=0;i<20;i++)p.sample(stale,2);
  assert(p.testing,'late results for a different view must be ignored');
  for(let i=0;i<100;i++)p.select('new',true);
  assert(!p.testing,'lost timers must release automatic scaling');
  const no=A.renderPath();
  for(let i=0;i<65;i++){no.elapsed(no.depth?1/60:1/35,60);no.select('same',true)}
  assert(no.depth&&!no.testing,'without GPU timestamps use elapsed intervals');
  for(let i=0;i<70;i++){no.elapsed(1/30,30);no.select('same',true)}
  assert(!no.depth&&!no.testing,'cap change allows separate decisions without GPU timestamps');
  no.elapsed(1/60,60);
  assert(no.select('same',true),'preserve the interactive decision');
  const moving=A.renderPath();moving.timed=true;
  for(let i=0;i<13;i++){
    moving.select('moving',true);
    if(moving.ticket)moving.sample(moving.ticket,30);
  }
  assert(moving.depth&&moving.testing);
  assert(!moving.select('moving',false)&&!moving.testing,'panning cancels an unconfirmed trial');
}
console.log('Conservative room ranges, '+checked+' glass projection samples, occlusion invalidation and depth-path timing passed.');
