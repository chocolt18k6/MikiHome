'use strict';
// Reproducible checks for the hand-offs and route corners visible in the
// motion dailies. Use a fixed idle frame to isolate the household IK layer.
// tools/review.cjs --scan also measures these in the final browser palette.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {source}=require('../tools/project.cjs');
const {Apt,room,walk,hero,time,order,slot,bind,poseFrame}=require('./companion.cjs');
for(const name of ['home-state','home-dressing','home-visits','home-continuity','home-continuity-items',
  'chores','home-housework','home-tidy-rig','home-tidy-items']){
  vm.runInNewContext(source(name),{Apt},{filename:name+'.js'});
}
const home=Apt.household(room,walk,time,1066),{life}=home;
time.setWeather('sun');time.paused=true;life.debug=true;home.setTracePreview(true);
const {sub,transform,clamp}=Apt;
const dt=1/30;
const dist=(p,q)=>1000*Math.hypot(...sub(p,q));
const angle=(a,b)=>{
  let trace=0;
  for(const j of [0,1,2,4,5,6,8,9,10])trace+=a[j]*b[j];
  return Math.acos(clamp((trace-1)/2,-1,1))*180/Math.PI;
};
let count=0;
function check(id,limits){
  time.set(21000*1440+802);life.seconds=0;
  home.preview(id,true);
  const bones=[...new Set(limits.map(([,name])=>name))].map(name=>[name,slot(name)*16]);
  const peak=limits.map(()=>0),samples=limits.map(()=>0);
  const prev={};
  let leaving=false;
  for(let i=0;i<1500;i++){
    home.advance(dt/2);home.advance(dt/2);
    if(life.scene.id!==id)break;
    const {frame,actor}=poseFrame(dt);
    count++;
    const phase=['seat','rise'].includes(life.phase)?hero.action:life.phase;
    for(const [key,index] of bones){
      const m=frame.subarray(index,index+16),p=transform(actor,transform(m,bind.get(index)));
      const last=prev[key],delta=last&&sub(p,last.p);
      if(last?.delta)limits.forEach(([stage,bone,k],j)=>{
        if(phase!==stage||bone!==key)return;
        const v=k==='angle'?angle(m,last.m):k==='step'?dist(p,last.p):dist(delta,last.delta);
        peak[j]=Math.max(peak[j],v);samples[j]++;
      });
      prev[key]={m,p,delta};
    }
    if(phase==='placed')break;
    if(!leaving&&phase==='stay'&&life.age>=18){
      time.set(21001*1440+370);home.resume();leaving=true;
    }
  }
  limits.forEach(([phase,key,metric,cap],j)=>{
    const label=[id,phase,key,metric].join('/');
    assert.ok(samples[j]>=8,label+' missing');
    if(process.env.MOTION_STATS)console.log(label,peak[j].toFixed(2));
    assert.ok(peak[j]>0&&peak[j]<cap,label+' '+peak[j].toFixed(2)+' exceeds '+cap);
  });
}
for(const id of ['sofaCookie','sofaChips']){
  check(id,[['finish','Middle3.R','angle',10],['stay','Head','delta',12]]);
}
check('study',[['finish','Hand.R','step',36],['finish','Hand.R','delta',19]]);
check('sofaBook',[['finish','Head','angle',9]]);
check('sofaFilmSide',[['stay','Middle3.R','angle',19],['finish','Thumb2.R','angle',19]]);
check('sillView',[['sit','Forearm.R','delta',15],['rise','Forearm.R','delta',17]]);
check('deskPC',[['rise','Shin.L','delta',19]]);
check('fridge',[['finish','Thumb2.L','angle',17]]);
check('dine',[['stay','Middle3.R','angle',20],['finish','Thumb2.R','angle',17]]);
for(const id of ['shelveNook','clearTea'])check(id,[['standWithItem','Head','angle',5]]);
for(const id of ['clearSnack','recycle'])check(id,[['handling','Thumb2.L','angle',17]]);

// Keep the same cushion through changes of activity. Check the last
// frame of one load-bearing posture against the first of the next.
const appointments={};
for(let d=21000;d<21100;d++)for(const event of Apt.routine(d,1066,time))appointments[event.id]??=event;
const slide=Apt.satchelRig(order,slot);
for(const [from,to,age] of [['sofaBook','sofaCurl',18],['sofaBook','sofaSide',18],
  ['sofaSide','sofaListen',18],['sofaCurl','sofaPhone',18],['sofaPadSide','sofaPad',18],
  ['sillTea','napSide',27.56],['sillTea','nap',9.065]]){
  time.set(appointments[to].at+1);
  assert.equal(home.scheduled().id,to);
  home.jump(from);life.age=age;life.weight=1;
  const head=slot('Head')*16;
  let last;
  for(let f=0;f<360;f++){
    const {frame,actor}=poseFrame(dt);
    const m=frame.subarray(head,head+16),p=transform(actor,transform(m,bind.get(head)));
    slide(frame,life,hero.seat);
    const bag=transform(actor,transform(frame.subarray(16*slot('Satchel')),[-.0724,.9645,.1465]));
    if(last&&from.startsWith('sofa')){
      const step=dist(last.bag,bag);
      assert.ok(step<38,from+' -> '+to+' bag jump '+step+' mm at '+life.phase);
    }
    if(last&&life.phase!==last.phase){
      const note=from+' -> '+to+' '+life.phase;
      if(process.env.MOTION_STATS)console.log(note,dist(last.p,p).toFixed(2),angle(last.m,m).toFixed(2));
      assert.ok(dist(last.p,p)<4&&angle(last.m,m)<3,note+' discontinuous gaze');
    }
    if(life.scene.id===to&&(!from.startsWith('sofa')||life.phase==='stay'&&life.age>=1.5))break;
    last={phase:life.phase,m,p,bag};
    if(!f)home.resume();
    home.advance(dt);
  }
  assert.equal(life.scene.id,to);
}

// Do not send her towards the door or the far side of the armrest only
// to reverse into the same aisle with her hands full.
for(const [from,to] of [['nook','guest'],['studio','desk'],['armEnd','lowShelf'],['armSnack','provisions']]){
  const start=home.spots[from],end=home.spots[to],route=home.paths.plan(start,end);
  const path=[start,...route];
  for(let i=1;i<path.length-1;i++){
    const a=path[i-1],b=path[i],c=path[i+1];
    const turn=(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z);
    assert.ok(turn>=-.05,from+' to '+to+' doubles back');
  }
}
// Rise towards the next activity. The shared seat must keep its normal
// entry yaw, and the first frame must still face the table.
{
  const chair=home.spots.diningWN.seat,entry=chair.yaw;
  for(const [to,side] of [['sofaBook',1],['sillView',-1]]){
    time.set(appointments[to].at+1);
    home.jump('dine');life.age=13;life.weight=1;
    home.resume();
    let rising=false;
    for(let i=0;i<360&&life.scene.id==='dine';i++){
      home.advance(dt);
      if(life.phase==='rise'&&!rising){
        assert.ok(Math.cos(hero.yaw-chair.face)>.999,'chair pose jumped');
        rising=true;
      }
    }
    assert.ok(rising&&life.scene.id===to);
    assert.ok(side*(hero.x-chair.x)>.25&&side*(hero.z-chair.z)<-.44,'wrong side for '+to);
    assert.equal(chair.yaw,entry);
  }
  const yaw=home.paths.diningExit(chair,home.spots.clearPlace);
  const x=chair.x+Math.sin(yaw)*chair.stand,z=chair.z+Math.cos(yaw)*chair.stand;
  assert.ok(Math.hypot(x-home.spots.clearPlace.x,z-home.spots.clearPlace.z)<.14);
  const first=home.paths.plan(home.spots.clearPlace,home.spots.sink)[0];
  assert.ok(first.x<3.7&&first.z>-.73,'long detour after collecting dishes');
  // In a normal day washing the plate can take precedence over the
  // next calendar activity. Check the actual rise, not just the planner.
  life.debug=false;home.setTracePreview(false);
  const breakfast=Apt.routine(21000,1066,time).find(row=>row.id==='dine');
  time.set(breakfast.at+1);home.jump();
  assert.equal(life.scene.id,'dine');
  time.set(life.next.at+.1);
  for(let f=0;f<600&&life.scene.id==='dine';f++)home.advance(dt);
  assert.equal(life.scene.id,'cleanDishes');
  assert.ok(Math.hypot(hero.x-life.spot.x,hero.z-life.spot.z)<.14,'missed dish pickup');
}
// The first two steps out of the window seat are shared by book and mug.
// Test angular acceleration across frame rates, including after a reset.
for(const hz of [24,30,60,120]){
  walk.reset();Object.assign(hero,{x:-1.312,z:-3.437,yaw:0});
  walk.orbit.yaw=0;life.task={stage:1};life.carry=0;
  let previous=0;
  for(let f=0;f<hz*.5;f++){
    const start=hero.yaw;
    walk.move(1/hz,.675,.738,false);
    const rate=(hero.yaw-start)*hz;
    assert.ok(Math.abs(rate)<3.36&&Math.abs(rate-previous)*hz<72,'abrupt carrying turn at '+hz+' Hz');
    previous=rate;
  }
  assert.ok(hero.yaw>.69&&hero.yaw<.76,'first turn did not settle');
}
console.log(count+' IK frames, dining exits, 4 routes and carrying turns at 24/30/60/120 Hz passed.');
