'use strict';
// Run in a separate Node process so the production store is never read.
// Use the GLB hierarchy, actual household, chore solver and hand geometry.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Apt:A,room,walk,hero,time,slot,order,bind,poseFrame}=require('./companion.cjs');
const read=f=>require('../tools/project.cjs').source(f);
for(const file of ['home-state','home-dressing','home-visits','home-continuity','home-continuity-items','chores','home-housework',
    'home-tidy-rig','home-tidy-items','destinations','home-outings','home-returns'])
  vm.runInNewContext(read(file),{Apt:A},{filename:file+'.js'});

const salt=1066,home=A.household(room,walk,time,salt),{life}=home;
time.setWeather('sun');time.paused=true;life.debug=true;home.setTracePreview(true);
const hands=['Hand.R','Hand.L'].map(n=>slot(n)*16);
const digits=['Thumb','Index','Middle','Ring','Little'].flatMap(name=>[1,2,3].map(n=>name+n));
const gripJoints=['R','L'].flatMap(side=>['Forearm',...digits].map(name=>{
  const joint=name+'.'+side;
  return {name:joint,start:slot(joint)*16,cuff:name==='Forearm'};
}));
const distance=(a,b)=>Math.hypot(...A.sub(a,b));
const rotation=(r,t)=>Math.acos(A.clamp((r.reduce((v,x,j)=>v+x*t[j],0)-1)*.5,-1,1));

// Observe targets before the ordinary two-bone solver. The test uses
// final skinning matrices after wrist correction to measure contact.
const drive=A.tidyHands;
const requested=new Map();
A.tidyHands=ctx=>{
  drive(ctx);
  for(const [s,{point,amount}] of ctx.arms){
    if(amount>.995)requested.set(s>0?1:0,A.add(ctx.hip,point));
  }
};
let peak=0,twist=0,roll=0,fingers=0,gap=0,samples=0,contacts=0,looks=0;
const watching={cleanDishes:1,clearTea:1,clearSnack:1,recycle:0,wipePlace:0,unpack:1,foldLinen:0};
const dt=1/30;
function exercise(id,variant=''){
  const job=A.chores[id],label=id+'/'+variant;
  home.preview(id,true,variant);
  let last,station=0,carried=false;
  const props=new Set();
  for(let i=0;i<60/dt;i++){
    home.advance(dt);
    requested.clear();
    const {frame}=poseFrame(dt);
    samples++;
    assert.ok(frame.every(Number.isFinite),label+' invalid bone');
    for(const p of life.props){
      props.add(p.id);
      assert.ok(p.model.every(Number.isFinite),label+' invalid prop '+p.id);
    }
    if(id==='unpack'&&life.task?.where==='parcel'&&(!life.task.stage||!life.task.arrived)){
      const bag=life.props.find(p=>p.id==='shoppingBag'||p.id==='openSack');
      if(bag){
        const parcel=life.props.find(p=>p.id==='parcel');
        assert.ok(parcel&&distance(bag.model.slice(12,15),parcel.model.slice(12,15))<.001,
          label+' wrapped parcel shifted in bag');
      }
    }
    if(life.phase==='handling'){
      const {stage,lean,gaze}=life.task;
      station|=1<<stage;
      // The torso may already be bent. Test the final head direction
      // against the moving work point, allowing for a small eye movement.
      if(watching[id]===stage&&lean>.95){
        assert.ok(gaze,label+' has no focus point');
        const head=frame.subarray(slot('Head')*16),hips=slot('Hips')*16;
        const eyes=A.transform(head,[0,1.413,.064]);
        const target=A.add(A.transform(frame.subarray(hips),bind.get(hips)),gaze);
        const forward=A.transform(head,[0,0,1],0),aim=A.unit(A.sub(target,eyes));
        const at=label+' @ '+life.age.toFixed(2);
        assert.ok(A.dot(forward,aim)>.935,at+' looking away from hands');
        assert.ok(forward[1]>aim[1]-.031,at+' chin too low');
        looks++;
      }
    }
    if(life.phase==='walk'&&life.task.stage){
      carried=true;
      assert.ok(life.props.length,label+' dropped item en route');
    }
    const points=hands.map(j=>A.transform(frame.subarray(j),bind.get(j)));
    const axes=hands.map(j=>frame.subarray(j,j+11));
    const at=label+' '+life.phase+' '+life.age.toFixed(3);
    for(const [k,goal] of requested){
      const d=distance(points[k],goal);
      assert.ok(d<.005,at+' wrist target miss '+d+' m');contacts++;
      gap=Math.max(gap,d);
    }
    if(last)for(let k=0;k<2;k++){
      const d=distance(points[k],last.points[k]),a=rotation(axes[k],last.axes[k]);
      assert.ok(d<.049,at+' abrupt displacement '+d+' m');
      assert.ok(a<.232,at+' abrupt twist '+a+' rad');
      peak=Math.max(peak,d);twist=Math.max(twist,a);
    }
    // Stable palms can still hide a sleeve flip or an abrupt finger curl.
    if(last&&id==='cleanDishes')for(const {name,start,cuff} of gripJoints){
      const step=rotation(frame.subarray(start,start+11),last.frame.subarray(start,start+11));
      assert.ok(step<(cuff?.26:.373),at+' '+name+' flipped '+step+' rad');
      if(cuff)roll=Math.max(roll,step);else fingers=Math.max(fingers,step);
    }
    last={points,axes,frame};
    if(life.phase==='placed')break;
  }
  assert.equal(life.phase,'placed',label+' unfinished');
  assert.equal(station,job.to?3:1,label+' missed a stop');
  assert.equal(carried,!!job.to,label+' did not walk to next station');
  if(job.kind)assert.ok(!life.traces[job.kind],label+' duplicate at origin');
  const dest={book:'shelved',snack:'pantry',tea:'washed',table:'drying'}[job.kind];
  if(dest)assert.ok(life.traces[dest],label+' missing at destination');
  if(id==='unpack'){
    const {model,bag}=A.tripTreat(variant||'panda');
    assert.ok(props.has('openSack')&&props.has('sackCord'));
    if(bag==='parcel')assert.ok(props.has(model==='pot'?'glazed':'gift-'+model),label+' missing gift');
    else assert.equal(life.traces.provisions.where,bag,label);
  }
}
for(const id of Object.keys(A.chores))exercise(id);
for(const place of ['pottery','jimbo','dome','tram','bakery','shiba','cats','jelly'])exercise('unpack',place);
assert.ok(contacts>2000);
assert.ok(looks>1200);
console.log(looks+' head-to-workpoint checks passed.');
console.log('Dish cleanup at 30 fps, max forearm step '+(roll*180/Math.PI).toFixed(2)+
  ' degrees, max finger step '+(fingers*180/Math.PI).toFixed(2)+' degrees.');
console.log(Object.keys(A.chores).length+' chores and eight extra unwrappings completed, '+samples+' frames and '+contacts+' hand contacts.');
console.log('Worst wrist target miss '+(gap*1000).toFixed(2)+' mm, step '+(peak*1000).toFixed(2)+' mm, rotation '+(twist*180/Math.PI).toFixed(2)+' degrees at 30 fps.');
