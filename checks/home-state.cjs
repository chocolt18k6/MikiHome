// Use the scripts from the actual HTML entry point, in browser order.
// Run with node checks/home-state.cjs. No DOM, network, GPU or real storage.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
function bundle(page,main){
  const files=[...read(page).matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(files.at(-1),main);
  assert.equal(new Set(files).size,files.length);
  const ctx=vm.createContext({setTimeout,clearTimeout});
  for(const file of files){
    const script=new vm.Script(read(file),{filename:file});
    if(file!==main)script.runInContext(ctx);
  }
  return vm.runInContext('Apt',ctx);
}
const A=bundle('companion.html','companion.js');
for(const key of ['homeContinuity','homeDressing','homeWardrobe','wardrobeHair','homeMemories',
  'drawMemories','buildContinuity','wallpaper','transferHands','albumView'])assert.equal(typeof A[key],'function',key);
assert.ok(!read('index.html').includes('home-wardrobe'));
const key='miki.home.life.v1',prefsKey='miki.home.v1';
function memory(text){
  const data=new Map([[prefsKey,'test-settings']]);
  if(text)data.set(key,text);
  let writes=0;
  return {
    getItem:id=>data.get(id)??null,setItem(id,v){assert.equal(id,key);data.set(id,v);writes++},
    removeItem(id){assert.equal(id,key);data.delete(id)},
    get raw(){return data.get(key)},get writes(){return writes}
  };
}
function clock(){
  const callbacks=new Map(),events={},document={hidden:false,addEventListener:on};
  function on(k,f){events[k]=f}
  return {addEventListener:on,document,events,
    setTimeout(f,n){assert.equal(n,12000);callbacks.set(f,f);return f},
    clearTimeout(f){callbacks.delete(f)},get pending(){return callbacks.size},
    fire(){for(const f of callbacks.keys())f()}
  };
}
function storageCases(){
  for(const text of [undefined,'{','[]','false','{"v":1,"seed":-2}', 'x'.repeat(18000)]){
    const disk=memory(text),store=A.createHomeStore(disk,clock());
    assert.ok(store.available&&Number.isInteger(store.seed));
    assert.equal(store.seed,JSON.parse(disk.raw).seed);
    assert.equal(store.section('__proto__'),null);
  }
  const denied=A.createHomeStore({getItem(){throw Error('blocked')}},clock());
  assert.equal(denied.available,false);
  denied.section('memories').spread=4;denied.changed();denied.flush();
  assert.equal(denied.section('memories').spread,4);
  const quota=A.createHomeStore({getItem(){},setItem(){throw Error('full')}},clock());
  assert.equal(quota.available,false);
  const disk=memory(),timer=clock(),a=A.createHomeStore(disk,timer);
  const b=A.createHomeStore(disk,clock()),first=a.section('memories');
  assert.equal(a.seed,b.seed);
  assert.equal(first,a.section('memories'));
  for(let i=0;i<=600;i++){first.best=i;a.changed()}
  assert.equal(timer.pending,1);assert.equal(disk.writes,1);
  timer.fire();
  assert.equal(timer.pending,0);assert.equal(disk.writes,2);
  Object.assign(b.section('memories'),{spread:8,best:19});
  b.changed();b.flush();
  first.seconds=23;a.changed();timer.events.pagehide();
  assert.deepEqual(JSON.parse(disk.raw).memories,{best:600,spread:8,seconds:23});
  first.seconds=24;a.changed();timer.document.hidden=true;timer.events.visibilitychange();
  assert.equal(JSON.parse(disk.raw).memories.seconds,24);
  assert.equal(timer.pending,0);
  const c=A.createHomeStore(disk,clock());
  assert.equal(c.section('memories').spread,8);
  assert.ok(c.erase());
  first.best=1234;a.changed();a.flush();b.changed();b.flush();
  assert.equal(disk.raw,undefined,'stale tab re-created cleared state');
  assert.equal(disk.getItem(prefsKey),'test-settings');
  const d=A.createHomeStore(disk,clock());
  assert.deepEqual(Object.keys(d.section('memories')),[]);
  assert.deepEqual([...Object.values(A.dailyPreferences({outfit:{},hair:'bad',frequency:1}))],['auto','auto','rare']);
  console.log('Bounded storage, offline fallback, coalescing, page exit, concurrent tabs and local reset passed.');
}
function fixture(date,salt=144,weather='auto',disk=memory()){
  A.homeStore=A.createHomeStore(disk,clock());
  const time=A.homeTime(A.clock(),null,new Date('2026-12-28T04:20:00Z'),salt^0x37d01234);
  time.set(Date.parse(date+'Z')/60000);
  time.setWeather(weather);
  const room=A.apartment(true),walk=A.walk(room),{hero}=walk;
  const home=A.household(room,walk,time,salt),{life}=home;
  const memories=A.homeMemories(hero),dress=A.homeDressing(hero,time,salt);
  const snapshots=A.homeSnapshots(hero,time),prefs=A.dailyPreferences();
  dress(prefs);
  const cams=A.dailyViews.map(view=>({cam:A.fixedView(view,16/9),view}));
  function tick(dt,debug=false){
    time.advance(dt);
    const steps=Math.max(1,Math.ceil(dt*45));
    for(let s=0;s<steps;s++)home.advance(dt/steps);
    dress(prefs);
    const view=cams.find(c=>c.view.id===A.dailyViewFor(life))||cams[0];
    snapshots.update(debug);
    memories.update(dt,{...view,debug,frequency:prefs.frequency});
  }
  return {hero,life,time,home,dress,memories,snapshots,prefs,tick,disk};
}

function previews(){
  const {hero,life,time,home,dress,memories,prefs,tick,disk}=fixture('2026-12-29T10:08:00');
  tick(0);A.homeStore.flush();const baseline=disk.raw;
  life.debug=true;home.setTracePreview(true);
  const featured=new Set();
  for(const [key,clip] of Object.entries(A.closeUps)){
    prefs.outfit=clip.outfit||'auto';
    home.inspect(key);dress(prefs);
    const shot=A.closeUpView(key,hero);
    assert.ok(shot&&[...shot.eye,...shot.aim,shot.fov].every(Number.isFinite),key);
    for(const aspect of [16/9,9/19]){
      const cam=A.fixedView(shot,aspect);
      assert.ok([...cam.vp,...cam.lens].every(Number.isFinite));
    }
    if(clip.outfit){assert.equal(life.outfit,clip.outfit);featured.add(clip.outfit)}
    if(key==='shelve'||key==='setTea'){
      for(let i=0;i<115;i++)tick(.05,true);
      assert.equal(life.phase,'placed');
    }
    tick(.03,true);
  }
  assert.equal(featured.size,8);
  for(const [outfit,autoHair] of [['classic','classic'],['winter','bun'],['lounge','bun'],['pajamas','loose'],
    ['marine','bun'],['petal','loose'],['trench','classic'],['duffle','loose']]){
    for(const hair of ['auto','classic','bun','loose']){
      Object.assign(prefs,{outfit,hair});dress(prefs);
      assert.equal(life.outfit,outfit);
      assert.equal(life.hair,hair==='auto'?autoHair:hair);
    }
  }
  for(const s of ['spring','summer','autumn','winter','newyear',...Object.keys(A.festivals)]){
    memories.update(0,{season:s,debug:true});assert.equal(life.memory.season,s);
  }
  home.preview('sofaBook');
  for(let i=0;i<800;i++)tick(.05,true);
  home.preview('sofaFilm');
  for(let i=0;i<600;i++)tick(.05,true);
  A.homeStore.flush();
  assert.equal(disk.raw,baseline,'preview changed the daily save');
  home.resume();life.debug=false;home.setTracePreview(false);
  time.setWeather('auto');memories.update(0,{season:'summer'});
  assert.equal(life.memory.season,'newyear');
  console.log(Object.keys(A.closeUps).length+' actual close-ups, all outfits, hair, seasonal overrides and isolated previews passed.');
}
function continuous(){
  let frames=0,changes=0;
  const seen=new Set();
  for(const [start,mode,salt] of [
    ['2026-12-28','heavySnow',946],['2026-07-16','heavyRain',119],
    ['2026-04-08','sun',2334],['2026-09-03','auto',415]
  ]){
    const {life,home,time,tick,disk}=fixture(start+'T00:00:00',salt,mode);
    let before=life.outfit,wakes=0,rests=0,wasSleep=false;
    const cases=new Set();
    const begin=time.time;
    for(let i=0;i<36020;i++){
      tick(.1);frames++;
      const here=life.scene.id;
      if(before!==life.outfit){
        assert.ok(life.hidden&&(life.private||life.away),here+' visible costume change');
        changes++;before=life.outfit;
      }
      seen.add(life.outfit);cases.add(here);
      if(here==='sleep'&&life.phase==='stay'){
        if(!wasSleep){rests++;wasSleep=true}
        assert.equal(life.outfit,'pajamas');assert.equal(life.hair,'loose');
      }else if(wasSleep){wasSleep=false;wakes++}
      if(here==='out'&&life.phase==='open')assert.equal(life.outfit,'classic');
      if(['walk','stay'].includes(life.phase)&&here==='dine')
        assert.notEqual(life.outfit,'pajamas',start+' missed getting dressed');
      if(i%120===0){assert.ok(Number.isFinite(life.now));A.homeStore.flush()}
    }
    assert.equal(rests,1);assert.equal(wakes,1);
    assert.ok(cases.size>11&&cases.has('bath')&&cases.has('dine'));
    assert.ok(time.time-begin>1440);
    A.homeStore.flush();
    assert.ok(disk.raw.length<3000);
    assert.ok(home.skipTarget().at>time.time);
  }
  assert.ok(changes>=8);
  assert.equal(seen.size,4);
  console.log(frames+' updates across four dates and weather patterns, '+changes+' hidden wardrobe changes and four long rests passed.');
}

function snapshotTests(){
  const sample='2026-12-28T16:13:00';
  const start=Date.parse(sample+'Z')/60000;
  const days=Math.floor(start/1440),salt=3819;
  const {time,disk,life,home,snapshots,tick}=fixture(sample,salt,'heavySnow');
  let chosen=0,previews=0;
  for(let day=days;day<days+365;day++){
    const list=A.routine(day,salt,time);
    const occasions=list.filter(e=>e.id==='photo');
    assert.ok(occasions.length<2);
    chosen+=occasions.length;
    for(let i=1;i<list.length;i++)assert.ok(list[i].at>list[i-1].at);
    for(const e of occasions){
      const after=list[list.indexOf(e)+1];
      assert.ok(after.at-e.at>=15);
    }
  }
  assert.ok(chosen>30&&chosen<360,'weather should permit some but not constant photography');
  home.inspect('snapshot');
  for(let frame=0;frame<240;frame++){
    tick(1/30,true);
    if(life.album.finder)previews++;
  }
  assert.ok(previews>200&&life.album.print);
  A.homeStore.flush();assert.ok(!JSON.parse(disk.raw).memories.photo);
  assert.ok(!snapshots.status());
  home.resume();home.jump();tick(0);
  assert.ok(!life.album.print);
  for(let i=0;i<14;i++){
    const planned=A.routine(days+i,salt,time).find(e=>e.id==='photo');
    if(!planned)continue;
    time.set(planned.at);home.jump();
    break;
  }
  assert.equal(life.scene.id,'photo');
  assert.equal(life.spot.name,'panorama');
  assert.ok(Math.abs(life.spot.x-2)>.3);
  tick(.05);const before=life.album.finder;
  assert.ok(before&&!life.album.print);
  for(let frame=0;frame<180;frame++)tick(1/30);
  assert.ok(life.album.print&&life.album.print===life.album.finder);
  const shot=life.album.print,at=shot.at;
  const exposure=A.snapshotLight(shot);
  assert.deepEqual(A.snapshotCamera(before).far,A.snapshotCamera(shot).far,'the shutter moved the skyline');
  assert.deepEqual(A.snapshotCamera(before).far,A.snapshotCamera({...shot,at:at+4}).far);
  assert.equal(exposure.environment.weather.snow,shot.sky[2]);
  assert.ok([...exposure.sky,...exposure.sun,...A.snapshotCamera(shot).far].every(Number.isFinite));
  A.homeStore.flush();
  assert.ok(snapshots.status().includes('雪'));
  const returnVisit=fixture(new Date(at*60000).toISOString().slice(0,19),salt,'heavySnow',disk);
  assert.equal(returnVisit.life.scene.id,'photo');
  assert.ok(returnVisit.life.age>=A.snapshotSettled);
  for(let i=0;i<180;i++)returnVisit.tick(1/30);
  assert.equal(returnVisit.life.album.finder,null);
  assert.equal(returnVisit.life.album.print.at,at);
  returnVisit.home.inspect('snapshot');returnVisit.tick(.15,true);
  assert.ok(returnVisit.life.album.finder,'a saved print prevented a manual replay');
  const other=fixture('2026-12-30T18:00:00',salt,'sun',disk);
  other.tick(.1);
  assert.equal(other.life.album.print.at,at);
  assert.equal(other.snapshots.status(),snapshots.status());
  assert.equal(other.time.weather.snow,0);
  assert.equal(other.life.album.print.sky[2],shot.sky[2]);
  assert.ok(JSON.stringify(shot).length<170);
  const invalid={v:1,seed:salt,memories:{photo:{...shot,sky:[3,0,2,1,1]}}};
  assert.equal(fixture(sample,salt,'sun',memory(JSON.stringify(invalid))).life.album.print,null);
  console.log('Exposure, reload, preview isolation and '+chosen+' window occasions over 365 snowy dates passed.');
}

function shutterContact(){
  const {Apt,room,hero,walk,time,slot,bind,poseFrame,fingerSurface}=require('./companion.cjs');
  vm.runInNewContext(require('../tools/project.cjs').source('home-snapshot'),{Apt});
  const {dot,sub,unit,transform}=Apt,surface=fingerSurface();
  const home=Apt.household(room,walk,time,76),{life}=home;
  home.jump('photo');life.age=0;
  let pressed=false,checked=0;
  const previous={};
  for(let i=1;i<1090;i++){
    home.advance(1/60);
    const {actor,frame}=poseFrame(),input=life.controls,m=life.props[0]?.model;
    function at(label){const off=slot(label)*16;return transform(actor,transform(frame.subarray(off),bind.get(off)))}
    for(const s of ['.R','.L']){
      const hand=at('Hand'+s),arm=unit(sub(hand,at('Forearm'+s))),palm=unit(sub(at('Middle1'+s),hand));
      assert.ok(dot(arm,palm)>.74,'wrist bent back at '+life.age);
      if(previous[s])assert.ok(Math.hypot(...sub(hand,previous[s]))<.02,'wrist step');
      previous[s]=hand;
      if(life.age<1.26||life.age>14.35)continue;
      const goal=input.thumbs[s==='.R'?1:0],center=transform(m,goal),n=transform(m,[0,0,-1],0);
      const tips=surface(frame,actor,'Thumb3'+s).map(p=>sub(p,center));
      const gap=Math.min(...tips.map(v=>dot(v,n)));
      assert.ok(Math.abs(gap)<.0008&&tips.some(p=>Math.hypot(...p)<.0026),'lost phone contact');
      if(s==='.R'&&Math.abs(life.age-6.86)<.009){
        const button=transform(m,[-.14*.073,-.25*.149,-.008]);
        assert.ok(surface(frame,actor,'Thumb3.R').some(p=>Math.hypot(...sub(p,button))<.002));
        pressed=true;
      }
      checked++;
    }
  }
  assert.ok(pressed&&checked>1500&&!life.props.length);
  console.log(checked+' skinned thumb samples, shutter, both wrists and release passed.');
}
function occasions(){
  const {time,life,memories,tick}=fixture('2027-04-10T23:59:59');
  tick(0);assert.equal(life.memory.season,'spring');
  tick(.2);assert.equal(life.memory.season,'birthday','crossing midnight');
  const before=time.time;
  memories.update(0,{debug:true,season:'lunar'});
  assert.equal(life.memory.season,'lunar');assert.equal(time.time,before);
  tick(0);assert.equal(life.memory.season,'birthday');
  for(const [date,season,both=false] of [
    ['2027-04-12','spring'],['2027-07-07','qixi'],['2027-08-08','qixi'],
    ['2027-12-24','christmas'],['2027-12-26','winter'],['2028-01-01','newyear'],
    ['2029-02-12','lunar'],['2029-02-14','valentine',true],['2029-02-15','lunar'],
    ['2029-02-19','winter'],['2037-02-14','valentine',true]
  ]){
    time.set(Date.parse(date+'T08:00:00Z')/60000);
    tick(0);assert.equal(life.memory.season,season,date);
    assert.equal(life.memory.lunarAccent,both,date);
    if(both){
      memories.update(0,{debug:true,season:'valentine'});
      assert.equal(life.memory.lunarAccent,false);
      memories.update(0,{debug:true,season:'auto'});assert.equal(life.memory.lunarAccent,true);
    }
  }
  console.log('Midnight, holidays, overlapping February dates and temporary overrides passed.');
}
storageCases();previews();occasions();snapshotTests();shutterContact();continuous();
