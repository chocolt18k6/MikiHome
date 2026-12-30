// Run with node checks/outings.cjs. Uses the actual entry point, simulation,
// in-memory storage and CPU geometry. Doesn't open the user's saved game.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const ctx=vm.createContext({setTimeout,clearTimeout});
for(const [,file] of read('companion.html').matchAll(/<script src="([^"]+)"/g)){
  const script=new vm.Script(read(file),{filename:file});
  if(file!=='companion.js')script.runInContext(ctx);
}
const A=vm.runInContext('Apt',ctx),salt=1066,day=20830;
const ids=Object.keys(A.tripPlaces);
assert.equal(ids.length,50);
assert.deepEqual(new Set(Object.keys(A.destinations)),new Set(ids));
assert.equal(new Set(Object.values(A.tripPlaces).map(s=>s.pin)).size,ids.length);
const room=A.apartment(true);
const sample=A.routine(day+8,salt,clock((day+8)*1440));
const idx=sample.findIndex(e=>e.special);
assert.ok(idx>0);
const start=sample[idx].at,length=sample[idx+1].at-start;
const key='miki.home.life.v1',plain=v=>JSON.parse(JSON.stringify(v));
const image=life=>life.travel.shots.map(s=>s.key).join(' ');
const store=(data={},host={})=>{
  const fake={
    getItem:k=>data[k],setItem(k,v){assert.equal(k,key);data[k]=v},removeItem(k){delete data[k]}
  };
  return A.createHomeStore(fake,{setTimeout:()=>1,clearTimeout(){},...host});
};
function clock(t,mode='sun'){
  const time=A.homeTime(A.clock(),null,new Date(2027,1,17),salt^0x37d01234);
  time.set(t);time.setWeather(mode);return time;
}
function setup(t,saved=store(),enabled=true,options){
  A.homeStore=saved;
  const time=clock(t),walk=A.walk(room),out=A.homeOutings;
  if(!enabled)A.homeOutings=null;
  let home;
  try{home=A.household(room,walk,time,salt,undefined,options)}finally{A.homeOutings=out}
  return {home,time,life:home.life,hero:walk.hero,saved};
}
function step(f,dt){
  const n=Math.ceil(dt*45);
  f.time.advance(dt);
  for(let i=0;i<n;i++)f.home.advance(dt/n);
}
// Entering the actual app during a hidden appointment must not create
// a trip, wind back the clock, change tomorrow, or wake her from sleep.
const boot=(t,disk={})=>setup(t,store(disk),true,{startAtHome:true});
{
  const covered=new Set();
  for(let i=1;i<sample.length-1;i++){
    const row=sample[i],pose=A.activities[row.id].pose;
    if(covered.has(pose)&&pose!=='private')continue;
    const t=row.at+.05,f=boot(t);
    assert.equal(f.time.time,t);
    assert.equal(f.life.next.at,sample[i+1].at);
    assert.ok(!f.life.away&&!f.life.hidden&&!f.life.private,row.id);
    assert.equal(f.life.scene.id,['out','private'].includes(pose)?'sillView':row.id);
    assert.equal(f.life.travel.shots.length,0);
    f.time.paused=true;step(f,.5);
    assert.equal(f.life.scene.id,f.home.scheduled().id);
    f.time.set(sample[i+1].at+.02);
    assert.equal(f.home.scheduled().id,sample[i+1].id);
    covered.add(pose);
  }
  assert.ok(covered.has('out')&&covered.has('private'));
  const sleep=sample.find(e=>e.id==='sleep');
  assert.equal(boot(sleep.at+1).life.scene.id,'sleep');
}
function route(duration,enabled){
  const f=setup(start-1.2,store(),enabled),{home,time,life,hero}=f;
  time.setDuration(duration);
  assert.equal(life.next.id,'out');
  const log=[],frame=1/12;
  let first=0,items=false;
  const phases=new Set();
  for(let i=0;i<(length*duration/24+44)*12;i++){
    step(f,frame);
    const {scene,spot,phase,age,away,entry,hidden}=life;
    if(scene.id==='out')phases.add(phase);
    log.push([time.time,scene.id,spot.name,phase,age,away,entry,hidden,hero.x,hero.z,hero.yaw,life.transfer?.kind].join('|'));
    if(!enabled)continue;
    if(phase==='outside'||phase==='return'){
      assert.equal(life.travel.shots.length,0,'nothing delivered before the door shuts');
      if(phase==='return')assert.ok(time.time>=start+length);
    }
    if(life.travel.shots.length&&!first){
      first=time.time;assert.equal(entry,0);assert.equal(away,false);
      assert.ok(first>start+length+3.37*24/duration);
    }
    if(phase==='finish'&&spot.name==='bench')items=true;
  }
  for(const phase of ['open','outside','return'])assert.ok(phases.has(phase),phase);
  if(enabled){
    assert.ok(first&&items);
    assert.ok([2,3].includes(life.travel.shots.length));assert.equal(life.travel.pins.length,1);
    const a=life.travel.shots[0],b=life.travel.shots.at(-1);
    assert.equal(b.frame,1);assert.equal(a.frame,0);
    if(life.travel.shots.length===3){
      const m=life.travel.shots[1];assert.ok(m.look?.pose);
      assert.ok(a.taken<m.taken&&m.taken<b.taken);
    }
    assert.equal(a.at,start);assert.equal(b.at,start);assert.equal(a.id,b.id);
    assert.ok(a.taken>start&&a.taken<b.taken&&b.taken<start+length);
    assert.equal(a.span,length);assert.notEqual(a.key,b.key);
  }
  return log;
}
for(const duration of [60,120,240]){
  const before=route(duration,false),after=route(duration,true);
  assert.deepEqual(after,before);
  console.log(duration+'-minute day: '+before.length+' frames matched including departure, time away, return and bag.');
}

function comeBack(f){
  const {time,life,home}=f;
  assert.equal(life.phase,'outside');
  time.set(life.next.at+.003);time.paused=true;
  step(f,.02);assert.equal(life.phase,'return');
  step(f,3.39);assert.equal(life.phase,'return');
  step(f,.02);assert.notEqual(life.phase,'return');f.saved.flush();
}
{
  const disk={};
  let f=setup(start+37,store(disk));
  assert.equal(f.life.travel.shots.length,0);
  f.saved.flush();assert.ok(!JSON.parse(disk[key]).memories?.outings);
  const left=JSON.parse(disk[key]).memories.awayTrip;
  assert.equal(left[0],start);
  const resumed={...disk},arrived=boot(start+38,resumed);
  assert.ok(!arrived.life.hidden&&!arrived.life.away);
  assert.equal(arrived.life.travel.shots.length,A.tripPrints(left).length);
  arrived.saved.flush();
  assert.equal(JSON.parse(resumed[key]).memories.awayTrip,null);
  assert.equal(image(boot(start+40,resumed).life),image(arrived.life));
  const reopened={...disk},late=setup(start+length+6,store(reopened));
  assert.equal(late.life.travel.shots.length,A.tripPrints(left).length);
  assert.equal(late.life.travel.shots[0].id,left[1]);
  late.saved.flush();assert.equal(JSON.parse(reopened[key]).memories.awayTrip,null);
  const nextWeek=setup(start+1440*7+25,store(reopened));
  assert.equal(image(nextWeek.life),image(late.life),'no fabricated activity while closed');
  f=setup(start+39,store(disk));comeBack(f);
  const keys=image(f.life),badge=f.life.travel.pins[0].id;
  f.life.travel.toggle(badge);f.saved.flush();
  f=setup(start+44,store(disk));
  assert.equal(image(f.life),keys);assert.equal(f.life.travel.pinned[0],badge);
  comeBack(f);assert.equal(image(f.life),keys,'reopening an outing cannot duplicate the reward');
  const old=JSON.parse(disk[key]).memories,copy=JSON.stringify(old);
  f.life.debug=true;f.home.setTracePreview(true);
  for(const id of ids){
    for(const k of ['travelBoard','travelMagnets']){
      f.home.inspect(k,id);assert.equal(f.life.travel.shots.length,3*ids.length);
      assert.equal(f.life.travel.shots[0].id,id);assert.equal(f.life.travel.pins[0].id,id);
      assert.equal(f.life.travel.pins.length,ids.length);
      f.life.travel.toggle(id);
    }
  }
  f.home.preview('out',false,'jelly');assert.equal(image(f.life),keys);
  for(let i=0;i<430;i++)step(f,.1);
  assert.equal(f.life.travel.shots[0].id,'jelly');assert.equal(f.life.travel.samples,false);
  f.home.inspect('travelBoard','jelly');
  assert.equal(f.life.travel.shots[0].id,'jelly');assert.equal(f.life.travel.samples,false);
  f.home.inspect('travelBoard','*jelly');
  assert.equal(f.life.travel.shots.length,3*ids.length);assert.equal(f.life.travel.samples,true);
  f.home.resume();
  f.life.debug=false;f.home.setTracePreview(false);f.saved.flush();
  assert.equal(image(f.life),keys);assert.equal(JSON.stringify(JSON.parse(disk[key]).memories),copy);
  f.life.debug=true;f.home.setTracePreview(true);f.home.preview('out',false,'gate');
  for(let i=0;i<220&&f.life.phase!=='outside';i++)step(f,.1);
  assert.equal(f.life.phase,'outside');
  f.life.debug=false;f.home.setTracePreview(false);f.home.resume();
  for(let i=0;i<150;i++)step(f,.1);
  assert.equal(image(f.life),keys,'a trial cannot leak during the return animation');
  assert.equal(f.saved.erase(),true);assert.equal(disk[key],undefined);
  assert.equal(setup(start-1,store(disk)).life.travel.shots.length,0);
  const blocked=A.createHomeStore({getItem(){throw Error('storage blocked')}});
  f=setup(start+42,blocked);comeBack(f);
  assert.equal(f.saved.available,false);assert.ok([2,3].includes(f.life.travel.shots.length));
  const earlier={},save=store(earlier);
  save.section('memories').outings=[[start+3000,'bay',122,1,1,16]];save.changed();save.flush();
  f=setup(start+39,store(earlier));comeBack(f);
  assert.equal(f.life.travel.shots[0].at,start,'the most recent return goes first after a clock reset');
  assert.equal(setup(start+208,store(earlier)).life.travel.shots[0].at,start);
  console.log('Actual door transition, reload at home or away, duplicate suppression, preview isolation, erase and memory-only mode passed.');
}

{
  const seen=new Set(),remember=new Set(),time=clock(start,'auto');
  const dbVisits={},saved=store(dbVisits),actor={scene:{pose:'out'},next:{},outfit:'lounge',hair:'bun'};
  A.homeStore=saved;
  const photos=A.homeOutings(actor,time,salt),poses=new Set();
  let selfies=0,helpers=0,missed=0;
  let log=[],count=0,local=0,standard=0;
  for(let d=day;d<day+9*365;d++){
    const schedule=A.routine(d,salt,time);
    const previous=JSON.stringify(schedule);
    for(const [i,event] of schedule.entries()){
      if(event.id!=='out')continue;
      const span=schedule[i+1].at-event.at;
      if(A.outerFor(event,salt,time)==='classic')standard++;
      if(event.errand){
        assert.ok(span>=25&&span<=64,span);
        actor.next.at=event.at+span;
        const previous=image(actor);
        photos.start(event);
        assert.equal(actor.visit.name,A.nearbyStops[event.errand][0]);
        photos.departed();photos.returned();
        assert.equal(image(actor),previous);local++;
        continue;
      }
      assert.ok(event.special&&span>=122,span);
      const trip=A.tripRecipe(event.at,span,salt,time,log);
      assert.deepEqual(trip,A.tripRecipe(event.at,span,salt,time,log));
      const [at,id,duration,sky,pin]=trip;
      const previousVisit=log.find(entry=>entry[1]===id);
      if(previousVisit)assert.notEqual(A.tripPair(previousVisit)[1].note,A.tripPair(trip)[1].note);
      assert.ok(!log.slice(0,6).some(e=>e[1]===id));
      if(A.tripPlaces[id].far)assert.ok(span>=190);
      if(A.tripPlaces[id].matinee)assert.ok(at%1440>=720);
      if(pin){assert.ok(!remember.has(id));remember.add(id)}
      assert.equal(at,event.at);assert.equal(duration,span);assert.ok(sky>=0&&sky<5);
      actor.next.at=event.at+span;
      photos.start(event);photos.departed();photos.returned();
      const newest=actor.travel.shots.filter(s=>s.at===at);
      assert.equal(newest[0].id,id);assert.equal(newest[0].pin,pin);
      assert.deepEqual(plain(newest.filter(s=>!s.look)),plain(A.tripPair(trip)));
      const pose=newest[1]?.look?.pose;
      if(pose){
        if(pose.selfie)selfies++;else helpers++;
        poses.add(pose.id);missed=0;
      }else assert.ok(++missed<=3);
      log=A.mergeOutings(log,[trip]);seen.add(id);count++;
      assert.ok(log.length<=40+ids.length);
      assert.ok(log.every((e,i)=>!i||log[i-1][0]>e[0]));
    }
    assert.equal(JSON.stringify(A.routine(d,salt,time)),previous);
  }
  assert.ok(count/(count+local)>.23&&count/(count+local)<.39);
  assert.ok(standard/(count+local)>.65&&standard/(count+local)<.85);
  assert.equal(poses.size,A.tripStances.length);
  assert.ok(selfies>count*.1&&helpers>count*.1&&selfies+helpers<count*.6);
  saved.flush();assert.ok(dbVisits[key].length<8192);
  console.log('In '+count+' visits: '+selfies+' selfies, '+helpers+' assisted pictures, all poses. Save: '+dbVisits[key].length+' characters.');
  assert.equal(seen.size,ids.length);assert.equal(remember.size,ids.length);
  assert.equal(log.filter(e=>e[4]).length,ids.length);
  const broken=[null,{},[0,'__proto__',1,0,1,2],[9,'gate',3,1,8,-1],
    [0,'toString',1,0,1,2],[Infinity,'gate',3,1,1,1],[1,'gate',0,2,0,2]];
  assert.equal(A.mergeOutings(broken,{},null,'').length,0);
  assert.equal(A.mergeOutings(log,log,broken).length,log.length);
  const db={},s=store(db);
  s.section('memories').outings=log;s.changed();s.flush();
  const old=JSON.parse(db[key]).memories;
  assert.ok(plain(old.outings).length<=40+ids.length&&db[key].length<8192);
  let f=setup(start-6,store(db));
  for(const id of ids)f.life.travel.toggle(id);
  f.saved.flush();
  assert.equal(f.life.travel.pinned.length,6);
  assert.deepEqual(plain(f.life.travel.pins.slice(0,6).map(s=>s.id)),ids.slice(-6).reverse());
  f=setup(start-6,store(db));
  assert.equal(f.life.travel.pinned[0],ids.at(-1));
  f.life.travel.toggle(ids.at(-1));assert.equal(f.life.travel.pinned.length,5);
  const a=store(db),b=store(db),recent=log[0][0];
  for(const [j,s] of [a,b].entries()){
    s.section('memories').outings=A.mergeOutings(log,[[recent+j+1,ids[j],56,2,0,21]]);
    s.changed();
  }
  b.flush();a.flush();
  assert.deepEqual(JSON.parse(db[key]).memories.outings.slice(0,2).map(e=>e[0]),[recent+2,recent+1]);
  console.log(count+' day trips and '+local+' errands in nine years. All 50 locations, retention, six front magnets and merging passed.');
}
// Portrait recipes survive the interval outside, later clothes changes,
// saved-state migration and deliberate visits to the same place.
{
  const outfits=['classic','lounge','pajamas','winter'],hair=['classic','bun','loose'];
  assert.equal(A.tripStances.length,12);
  for(const pose of A.tripStances)for(const outfit of [...outfits,...Object.keys(A.outerwear)])for(const style of hair){
    const look={outfit,hair:style},life={scene:{pose:'out'},debug:true,preview:true,...look};
    A.homeStore=store();
    const o=A.homeOutings(life,clock(start),salt);
    o.mode(true);
    life.travel.choice=pose.id;
    o.start({at:start,variant:'showa'});o.departed(true);
    o.departed();life.outfit='classic';life.hair='loose';o.returned();
    const [first,photo,last]=life.travel.shots;
    assert.equal(first.id,'showa');assert.equal(first.frame,0);
    assert.equal(photo.frame,2);assert.equal(last.frame,1);
    assert.deepEqual(plain(photo.look),plain({...look,pose}));
    assert.ok(photo.taken>first.taken&&photo.taken<last.taken);
    assert.equal(new Set(life.travel.shots.map(s=>s.key)).size,3);
    o.mode(false);assert.equal(life.travel.shots.length,0);
  }
  const old=[start,'shiba',64,1,1,88];
  for(const e of [old,[...old,54],[...old,54,4]])assert.deepEqual(plain(A.tripPrints(e)),plain(A.tripPair(e)));
  for(const code of [0,157,170,512,669,-1,3.25,'1',null])assert.equal(A.mergeOutings([[...old,54,code]]).length,0);
  const disk={},saved=store(disk),time=clock(start);
  const actor={scene:{pose:'out'},next:{at:start+length},outfit:'classic',hair:'classic'};
  A.homeStore=saved;
  const trip=A.homeOutings(actor,time,salt,{outfit:'classic',hair:'loose'});
  let at=start,found=false;
  for(let i=0;i<6&&!found;i++){
    time.set(at);actor.next.at=at+length;
    trip.start({at});actor.outfit='winter';actor.hair='bun';trip.departed();
    saved.flush();
    const entry=JSON.parse(disk[key]).memories.awayTrip;
    assert.equal(entry[0],at);
    assert.equal(entry.length,8);assert.ok(!actor.travel.shots.some(s=>s.at===at));
    actor.outfit='pajamas';actor.hair='loose';
    trip.departed();saved.flush();assert.deepEqual(JSON.parse(disk[key]).memories.awayTrip,entry);
    const photos=A.tripPrints(entry);
    if(photos.length===3){
      found=true;assert.equal(photos[1].look.outfit,'winter');assert.equal(photos[1].look.hair,'bun');
      const loaded=store(disk);A.homeStore=loaded;
      time.set(at+7);const o=A.homeOutings(actor,time,salt,{outfit:'lounge',hair:'loose'});
      o.start({at});o.departed(true);o.returned();loaded.flush();
      assert.deepEqual(plain(actor.travel.shots.slice(0,3)),plain(photos));
      const copy=store(disk);A.homeStore=copy;
      A.homeOutings(actor,clock(at+length+10),salt,{outfit:'classic'});
      assert.deepEqual(plain(actor.travel.shots.slice(0,3)),plain(photos));
    }else{trip.returned();saved.flush()}
    at+=1440;
  }
  assert.equal(found,true);
  // Starting up with the door already closed resolves auto hair in the
  // same way as the first wardrobe update.
  for(const [outfit,style] of [['classic','classic'],['winter','bun'],['lounge','bun'],['pajamas','loose']]){
    A.homeStore=store();
    const o=A.homeOutings(actor,clock(start+1),salt,{outfit,hair:'auto'});
    actor.next.at=start+length;o.start({at:start});o.departed(true);
    const code=A.homeStore.section('memories').awayTrip[7]-1;
    assert.equal(code%4,outfits.indexOf(outfit));assert.equal(Math.floor(code/4)%3,hair.indexOf(style));
  }
  console.log('All 288 pose and appearance combinations, door-time capture, later clothes changes and old recipes passed.');
}

function checkMesh(mesh){
  const {data,indices}=mesh;
  assert.ok(data.length&&data.length%10===0&&indices.length%3===0);
  assert.ok(data.every(Number.isFinite));
  assert.ok(indices.every(k=>Number.isInteger(k)&&k>=0&&k<data.length/10));
}
{
  const f=setup(start),{home,hero,life}=f;
  life.debug=true;home.setTracePreview(true);home.inspect('travelBoard','gate');
  const check=(cam,point,expected)=>{
    const m=cam.vp;
    const w=point[0]*m[3]+point[1]*m[7]+point[2]*m[11]+m[15];
    const [x,y]=A.transform(m,point).map(n=>n/w);
    assert.ok(x>=-1&&x<=1&&y>=-1&&y<=1);
    assert.equal(A.pickTravelPrint(room,life,cam,x,y)?.key,expected.key);
  };
  for(const aspect of [16/9,9/19]){
    const board=A.fixedView(A.closeUpView('travelBoard',hero),aspect);
    assert.equal(room.tripCards.length,16);
    room.tripCards.forEach(({center},i)=>check(board,center,life.travel.shots[i]));
    const door=A.fixedView(A.closeUpView('travelMagnets',hero),aspect);
    A.magnetSlots.forEach(([x,y],i)=>check(door,[4.439+x,y,3.936],life.travel.pins[i]));
  }
  // The two daily game room cameras have very different angles. Both
  // should be able to open the latest pair without switching to debug.
  for(const view of A.dailyViews.filter(v=>v.room==='studio')){
    const cam=A.fixedView(view,16/9);
    for(const i of [0,1])check(cam,room.tripCards[i].center,life.travel.shots[i]);
  }
  const pinView=A.closeUpView('travelMagnets',hero);
  for(const fraction of [0,.35,.725,1]){
    life.fridge=fraction;
    const door=A.rotation(1.518*fraction,4.439,3.983);
    const rotate=p=>A.transform(door,A.sub(p,[4.439,0,3.983]));
    const cam=A.fixedView({...pinView,eye:rotate(pinView.eye),aim:rotate(pinView.aim)},16/9);
    for(const [i,[x,y]] of A.magnetSlots.entries())
      check(cam,A.transform(door,[x,y,-.047]),life.travel.pins[i]);
  }
  life.fridge=0;
  let total=0;
  for(const [index,id] of ids.entries()){
    const badge=new A.Batch();
    A.tripBadge(badge,id,A.magnetSlots[index%6]);checkMesh(badge);
    for(const [month,sky] of [[0,4],[3,1],[6,3],[10,0]]){
      const recipe=A.tripRecipe(Date.UTC(2027,month,11)/60000+838,112,salt,f.time,[],id);
      recipe[3]=sky;
      const [a,b]=A.tripPair(recipe);
      const scene=A.tripScene(a);
      assert.equal(scene.views.length,2);
      assert.notDeepEqual(scene.views[0].eye,scene.views[1].eye);
      assert.ok(scene.text.length<=16);
      for(const lens of scene.views){
        assert.ok(lens.eye.every(Number.isFinite)&&lens.aim.every(Number.isFinite));
        assert.ok(lens.fov>12&&lens.fov<110&&(lens.glow||[]).length<=12);
      }
      assert.ok(a.note&&b.note);assert.notEqual(a.note,b.note);checkMesh(scene.mesh);
      const replay=A.tripPair(JSON.parse(JSON.stringify(recipe)));
      assert.equal(replay[0].note,a.note);assert.equal(replay[1].note,b.note);
      total+=scene.mesh.indices.length/3;
    }
  }
  console.log('All 100 landscape compositions, four seasons of geometry ('+total+' triangles checked), all 50 pins and both tap layouts passed.');
}
