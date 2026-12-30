'use strict';
// Run with node checks/quiet-days.cjs. Use the same script order and derived
// room as the browser. The store and wall clock are local to this process.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const assert=require("node:assert/strict"),vm=require("node:vm");const ctx=vm.createContext({setTimeout,clearTimeout});
for(const [,f] of read('companion.html').matchAll(/<script src="([^"]+)"/g))if(f!=='companion.js')new vm.Script(read(f),{filename:f}).runInContext(ctx);
const A=vm.runInContext("Apt",ctx),salt=1066,day=20830;function clock(t=day*1440,mode='sun'){const x=A.homeTime(A.clock(),null,new Date(2027,1,17),salt^0x37d01234);x.set(t);x.setWeather(mode);return x}
const room=A.apartment(true),mem={},store=(data=mem)=>A.createHomeStore({getItem:k=>data[k],setItem(k,v){data[k]=v},removeItem(k){delete data[k]}},{setTimeout:()=>1,clearTimeout(){}});

function roomAt(d,m,speed=60){
  const t=clock(d*1440+m);
  t.setDuration(speed);A.homeStore=store({});
  const walk=A.walk(room),home=A.household(room,walk,t,salt),{life,focus}=home;
  const dress=A.homeDressing(walk.hero,t,salt);
  const step=dt=>{home.advance(dt);dress({outfit:'auto',hair:'auto'})};
  step(0);
  let wall=100000;
  const advance=(elapsed,hidden=false)=>{
    const frames=hidden?1:Math.ceil(elapsed*24);
    for(let i=0;i<frames;i++){
      wall+=1000*elapsed/frames;
      focus.tick(wall,hidden?0:elapsed/frames,step);
      step(hidden?0:elapsed/frames);
    }
  };
  const start=(length=25)=>{
    assert.ok(focus.start(length,wall));home.advance(0);
    assert.equal(life.focus.rest,length*60);
  };
  return {life,t,home,hero:walk.hero,advance,start,pause:()=>focus.pause(wall),focus};
}
const near=(u,v,b=.0005)=>assert.ok(Math.abs(u-v)<b,u+' should be near '+v);
for(const duration of [60,120,240]){
  const f=roomAt(day,807,duration);
  const {t,life}=f;
  f.start(45);
  const cursor=t.time;
  f.advance(1);
  near(t.time-cursor,24/duration);
  f.advance(21);
  assert.equal(life.scene.id,'work');
  assert.equal(f.hero.action,'seated');
  assert.ok(life.focus.joined);
  const at=t.time;
  f.advance(4);near(t.time,at+4/60);
  f.pause();
  const frozen=t.time;
  f.advance(30,true);
  near(t.time,frozen);near(life.focus.rest,45*60-26);
  f.pause();
  const after=life.focus.rest;
  f.advance(after-1,true);near(life.focus.rest,1);near(t.time,frozen+(after-1)/60);
  f.advance(1);
  assert.ok(!life.focus.active);assert.equal(life.focus.completed,1);
  const then=t.time;f.advance(1);near(t.time,then+24/duration);
  f.advance(20);
  assert.notEqual(life.scene.id,'work');
  assert.equal(t.duration,duration);
}
{
  const f=roomAt(day,111,240);
  f.start();f.advance(1500,true);
  assert.ok(!f.life.focus.active&&!f.life.focus.joined);
  assert.equal(f.life.scene.id,'sleep');near(f.t.time%1440,261);
  assert.ok(f.life.blackout>.99,'timer cannot wake her');
}
{
  const f=roomAt(day,470);
  f.start();assert.equal(f.life.focus.reason,'sleep');f.advance(6);
  assert.equal(f.life.scene.id,'sleep');
  f.advance(34);
  assert.equal(f.life.scene.id,'wash');
  f.advance(36);
  assert.ok(f.life.focus.joined);
  assert.notEqual(f.life.outfit,'pajamas');
  assert.ok(!f.life.blackout);
  f.t.setDuration(240);
  const mark=f.t.time;f.advance(120,true);near(f.t.time,mark+2);
  f.focus.end();f.advance(2);near(f.t.time,mark+2.2);
  assert.equal(f.life.focus.completed,0);
}
for(const hidden of [false,true]){
  const before=roomAt(day,470,240);
  before.start();before.advance(373,hidden);
  assert.ok(before.life.focus.joined);
  assert.notEqual(before.life.outfit,'pajamas');
  near(before.t.time%1440,494.46,.2);
  const f=roomAt(day+8,1099),{t,life}=f;
  assert.ok(life.away);const back=life.next.at;
  f.start(60);assert.equal(life.focus.reason,'out');
  f.advance(7,hidden);
  assert.ok(life.away);assert.ok(!life.focus.joined&&t.time<back);
  f.advance(74,hidden);
  assert.ok(life.travel.shots.length>=2,'photos delivered once at home');
  assert.equal(life.room,'kitchen');assert.ok(life.focus.joined);
  near(life.focus.rest,3519);
  const when=t.time;
  f.advance(127,true);near(t.time-when,127/60);
  f.focus.end();f.advance(30);
  assert.ok(!life.focus.joined&&life.entry===0);
}
{
  const f=roomAt(day,1435);
  f.start(60);f.advance(33);
  assert.equal(f.life.scene.id,'work');
  f.advance(3567,true);f.advance(55);
  assert.equal(f.life.scene.id,'sleep','keep the long rest after late work');
}
console.log('Focus survives hidden tabs, early finish, hold/resume, sleep, errands, midnight and every calendar speed.');

for(const frequency of ['rare','normal','off'])for(const i of [0,4]){
  const f=roomAt(day,807),memories=A.homeMemories(f.hero);
  const view=A.dailyViews[i],cam=A.fixedView(view,16/9);
  const cue=A.homeCues(A.seed(81)),sounds=[];
  let count=0,active=false,placed=false;
  f.start();
  for(let n=0;n<46*12;n++){
    f.advance(1/12);
    memories.update(1/12,{frequency,view,cam});
    if(f.life.memory.tea)placed=true;
    if(f.life.ack&&!active)count++;
    active=!!f.life.ack;
    if(f.life.focus.joined){
      f.life.controls=A.laptopInput(f.life.age);
      cue(1/12,f.hero,f.t.weather,id=>sounds.push(id));
    }
  }
  assert.equal(count,+(frequency!=='off'&&i===0));
  assert.equal(placed,frequency!=='off');
  assert.ok(!sounds.some(id=>/^(key|mouse)/.test(id)),'silent laptop in focus mode');
}
console.log('Once-only greeting, off switch, shared tea, camera bearing and quiet typing passed.');

{
  const start=day*1440,heading=clock(start,'auto');
  let errand=0,trip=0,classic=0;
  const wardrobe=new Set(),stops=new Set();
  for(let d=day;d<day+1095;d++){
    const list=A.routine(d,salt,heading);
    assert.equal(list.filter(e=>e.id==='dine').length,3);
    assert.equal(list.filter(e=>e.id==='sleep').length,1);
    assert.ok(list.filter(e=>e.special).length<=1);
    const first=list.find(e=>e.id==='out');
    for(const [i,event] of list.entries()){
      const prev=list[i-1],next=list[i+1];
      if(prev){
        assert.ok(event.at-prev.at>=8,'short or negative slot '+d);
        assert.notEqual(event.id,prev.id,'unnecessary restart '+d+' '+event.id);
      }
      if(event.id!=='out')continue;
      const duration=next.at-event.at;
      if(event.errand){
        assert.ok(!event.special&&duration>=26&&duration<=63);errand++;stops.add(event.errand);
      }else{
        assert.ok(event.special&&duration>=122&&duration<280);
        if(event.at%1440<720)assert.ok(duration>82);
        trip++;
      }
      const look=A.outerFor(first,salt,heading);
      wardrobe.add(look);if(look==='classic')classic++;
    }
  }
  assert.equal(stops.size,8);assert.equal(wardrobe.size,5);
  const chance=trip/(trip+errand),share=classic/(trip+errand);
  assert.ok(chance>.22&&chance<.36&&share>.65&&share<.86);
  const choose=weather=>{
    for(let at=0;at<64;at++){
      const mode=A.outerFor({at},salt,{weather});
      if(mode!=='classic')return mode;
    }
  };
  for(const [weather,id] of [[{temp:27},'marine'],[{temp:22},'petal'],[{temp:19,rain:.3},'trench'],
    [{temp:12},'trench'],[{temp:1},'duffle'],[{temp:15,snow:.1},'duffle']])
    assert.equal(choose(weather),id);
  console.log('1095 days: '+errand+' local errands, '+trip+' special outings and '+classic+' departures in the classic look.');
}
{
  const at=day*1440+560,after=at+190;
  const examples=['bakery','pottery','dome','jimbo','panda','shiba','tram'];
  const log=examples.map((id,i)=>[at-i,id,190,0,0,213]);
  const goods=A.returnedSouvenirs(log);
  assert.equal(goods.figure.model,'panda');assert.equal(goods.bread.site,'bakery');
  assert.ok(A.bakeryBreakfast({travel:{goods}},at+1440));
  assert.ok(!A.bakeryBreakfast({travel:{goods}},at+2880));
  const kinds=new Set();
  for(const id of Object.keys(A.tripPlaces)){
    const treat=A.tripTreat(id);
    assert.ok(A.activities[treat.follow]&&treat.note?.length>4);
    kinds.add(treat.key);
  }
  assert.equal(kinds.size,7);
  const list=[{at,id:'out'},{at:after,id:'dine'},{at:after+36,id:'sillView'},
    {at:after+69,id:'sofaFilm'},{at:after+116,id:'wc'}];
  const life={travel:{goods}};
  assert.equal(A.afterTrip(list,1,life),list[1]);
  assert.equal(A.afterTrip(list,2,life).id,'sofaCookie');
  assert.equal(A.afterTrip(list,3,life),list[3]);
  const ctx=roomAt(day,815);
  const recent={...A.tripTreat('tram'),at:at-25,back:day*1440+780};
  ctx.life.travel.goods={latest:recent};
  ctx.life.traces.book={where:'sofa'};
  const before=ctx.home.scheduled();
  assert.equal(before.id,'sofaBook');
  delete ctx.life.traces.book;
  assert.equal(ctx.home.scheduled(),before,'picking up a book must not change rooms');
}
console.log('Fifty souvenir mappings, return activities, pickup continuity and next-day pastry passed.');

// The preview has its own lighting. It cannot seek the room or create a
// saved photograph. Ordinary exposures can keep the original burst phase.
{
  A.homeStore=store({});
  const t=clock(day*1440+590,'snow');
  t.setMoon(3);t.setDuration(240);t.paused=true;
  const original=[t.time,t.mode,t.weather.snow,t.astro.phase,t.duration];
  const life={scene:A.activities.photo,age:7,phase:'stay',plan:{}};
  const album=A.homeSnapshots({life},t);
  for(const event of ['fireworks','rainbow']){
    t.setSpectacle(event);
    const field=event==='rainbow'?'bow':'fireworks';
    assert.equal(t.previewSky.events[field],1);
    life.plan={};album.update(true);
    assert.equal(A.snapshotLight(life.album.print).environment.events[field],1);
    assert.equal(A.homeStore.section('memories').photo,undefined);
    t.setSpectacle('auto');
    assert.equal(t.previewSky,null);
    assert.deepEqual([t.time,t.mode,t.weather.snow,t.astro.phase,t.duration],original);
    assert.ok(t.paused&&!t.events.bow&&!t.events.fireworks);
  }
  t.paused=false;t.setWeather('auto');t.setMoon(null);
  const start=Date.UTC(2027,0,1)/86400000;
  let bows=0,shows=0,saved=0;
  for(let d=start;d<start+365;d++){
    let bow=false,show=false;
    for(let m=0;m<1440;m+=9){
      t.set(1440*d+m);
      const events=t.events;
      for(const v of [events.bow,events.fireworks])assert.ok(v>=0&&v<=1);
      if(events.bow>.27){
        bow=true;assert.ok(t.astro.sun[1]>0&&t.weather.snow<.007);
        const prior=m;t.set(1440*d+prior+.99999);
        const a=t.events.bow;t.set(1440*d+prior+1.00001);
        near(a,t.events.bow,.0001);
      }else if(events.fireworks>.27){
        show=true;assert.ok(t.astro.sun[1]<0&&t.weather.rain<.096);
        if(!saved){
          t.seconds=782.25;life.plan={};album.update(false);
          const photo=A.homeStore.section('memories').photo;
          const display=A.snapshotLight(photo).environment;
          near(display.events.fireworks,events.fireworks,.001);near(display.seconds,t.seconds);
          saved++;assert.equal(photo.event.length,4);
        }
      }
    }
    bows+=+bow;shows+=+show;
  }
  assert.ok(saved===1&&bows>=3&&bows<46&&shows>=5&&shows<29);
  console.log('Calendar sky, safe preview and replay passed. '+bows+' rainbows and '+shows+' fireworks evenings in the sample year.');
}

// Every line fits the single HUD bubble. Arrivals, identical destinations
// and an artificial clip start must not announce an intention.
{
  const f=roomAt(day,807),{life,home}=f;
  assert.equal(life.departure,null);
  const check=text=>{
    assert.ok(typeof text==='string'&&text.length<=28&&/^[^。！？\n]+[。！？]$/.test(text),text);
    assert.doesNotMatch(text,/undefined|null| · |我去忙一下/);
    return text;
  };
  for(const scene of Object.values(A.activities)){
    const spot=home.spots[scene.spot]||home.spots.studio;
    check(A.departureLine({...life,scene,visit:null},scene.room,spot));
  }
  const outing=visit=>check(A.departureLine({...life,scene:A.activities.out,visit},'outside',home.spots.door));
  const remarks=[...Object.keys(A.tripPlaces).map(site=>outing({site})),
    ...Object.keys(A.nearbyStops).map(errand=>outing({errand}))];
  assert.equal(new Set(remarks).size,remarks.length);
  for(const scene of ['sillRead','dine','text','out','wc','sleep']){
    home.preview(scene,true);
    assert.equal(life.departure,null);
  }
  home.jump('sofaPhone');
  home.resume();
  f.start();
  for(let i=0;i<180&&!life.departure;i++)f.advance(.1);
  assert.equal(life.departure.from,'living');assert.equal(life.departure.to,'kitchen');
  assert.match(life.departure.line,/专注/);
  const line=life.departure;
  f.advance(12);
  assert.equal(life.departure,line,'the walk/arrival announced twice');
  home.jump('sillRead');assert.equal(life.departure,null);
}

// Run full arrivals and departures. At the shortest day length, there
// is the least time between ordinary activities to finish a chore.
{
  const t=clock(day*1440,'auto'),n=16;
  A.homeStore=store({});
  const home=A.household(room,A.walk(room),t,salt),{life}=home;
  const meals=new Set(),nights=new Set(),visits=new Set(),expected=new Set(),tasks=new Set();
  let washes=0,previous=null,message=null,departures=0,local=0;
  for(let i=0;i<36000*n;i++){
    t.time=day*1440+i*.04;
    if(i%36000===0){
      t.set(t.time);
      for(const e of A.routine(day+i/36000,salt,t))if(e.id==='out')expected.add(e.at);
    }
    const from=life.room,prior=life.phase;
    home.advance(.1);
    if(life.departure!==message){
      message=life.departure;
      assert.equal(life.phase,'walk');
      assert.notEqual(message.from,message.to);
      assert.equal(message.from,from);
      assert.ok(message.line&&message.at===life.seconds);
      departures++;
    }else if(prior!=='walk'&&life.phase==='walk'){
      assert.equal(life.scene.room===from||['stroll','soda','text','coffee','out'].includes(life.scene.id)||!!life.task?.stage,true,life.scene.id+' from '+from);
      local++;
    }
    if(life.task&&previous!==life.task){
      tasks.add(life.task.id);
      if(life.task.kind)assert.ok(life.traces[life.task.kind],'empty chore');
      if(life.task.id==='cleanDishes')washes++;
    }
    previous=life.task;
    if(life.phase==='walk')assert.ok(life.age<28,'stuck on route '+life.scene.id);
    if(life.away)visits.add(life.visit.at);
    if(life.phase==='stay'&&life.scene.id==='dine')meals.add(life.plan);
    if(life.phase==='stay'&&life.scene.id==='sleep')nights.add(Math.floor(t.time/1440));
  }
  assert.equal(meals.size,3*n);assert.equal(washes,meals.size);
  assert.equal(nights.size,n);assert.deepEqual(visits,expected);
  assert.ok(tasks.size>=8);
  assert.ok(departures>n*10&&local>n*3,'missing departures or no same-room routes');
  console.log(n+' whole days of movement. All '+washes+' meals, cleanups, nightly rests and '+visits.size+' outings occurred.');
}
