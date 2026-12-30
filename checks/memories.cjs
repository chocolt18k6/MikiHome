// Offline regression checks for the shared-home gestures, progress and sets.
// Reuse the same released skeleton and seat solver as the main companion test.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Apt,room,walk,hero,time,raw,length,model,order,slot,bind}=require('./companion.cjs');
const scripts=['home-continuity','home-continuity-items','home-festivals','home-festival-room','home-festival-table','home-festival-art',
  'home-memories','home-memories-decor','home-memories-wallpaper'];
const ctx={Apt};vm.runInNewContext(scripts.map(id=>require('../tools/project.cjs').source(id)).join('\n'),ctx);
const {dot,unit,sub,transform,clamp}=Apt;
const poseSeat=Apt.seatRig(order,slot),poseHome=Apt.homeRig(order,slot);
const stride=model.skins[0].joints.length*16;
const clips={};
for(const key of ['tide','walk']){
  const {frames,view}=model.animations.find(a=>a.extras?.[key]).extras[key];
  const offset=model.bufferViews[view].byteOffset;
  const matrices=new Float32Array(raw.buffer,raw.byteOffset+28+length+offset,frames*stride);
  clips[key]={frames,matrices,original:matrices};
}
Apt.relaxMotion(clips,order,slot);
function pose(){
 const i=(Math.floor(hero.life.seconds*24)%clips.tide.frames)*stride;
 const frame=clips.tide.matrices.slice(i,i+stride);
 if(hero.seat)poseSeat(frame,hero.seat,hero.life.seconds);
 poseHome(frame,hero);return frame;
}
const bone=(frame,n)=>frame.subarray(slot(n)*16,slot(n)*16+16);
const at=(frame,n)=>transform(bone(frame,n),bind.get(slot(n)*16));
const angle=(a,b)=>{
 let trace=0;for(const i of [0,1,2,4,5,6,8,9,10])trace+=a[i]*b[i];
 return Math.acos(clamp((trace-1)/2,-1,1));
};

const storage={};
let writes=0;
Apt.homeStore={section:id=>(storage[id]??={}),changed:()=>writes++};
const day=s=>Date.parse(s+'T00:00:00Z')/86400000;
const frame=(view,aspect=16/9)=>Apt.fixedView(view,aspect);
const daily=id=>Apt.dailyViews.find(v=>v.id===id);
function fixture(id='sofaBook'){
  const scene=Apt.activities[id],game=Apt.arcade();
  const life={now:day('2026-12-22')*1440+1390,minute:1390,seconds:0,phase:'stay',weight:1,age:0,cutId:0,
    plan:{seed:91,read:clock=>({clock})},scene,room:scene.room,props:[],screen:scene.screen};
  const actor={x:3.461,z:-1.934,yaw:-Math.PI/2,life,seat:{},game};
  if(scene.room==='studio')Object.assign(actor,{x:-1.691,z:-4.119,yaw:Math.PI/2});
  const controller=Apt.homeMemories(actor);
  function step(dt,options={}){
    life.age+=dt;life.seconds+=dt;life.now+=.4*dt;
    controller.update(dt,options);
  }
  return {life,actor,game,step,...controller};
}

function progress(){
  const read=fixture();
  read.step(0);read.step(13.94);assert.equal(read.status().page,1);
  read.step(.45);assert.equal(read.status().page,3);
  read.step(0);assert.equal(read.status().page,3,'duplicate render');
  read.life.now+=1440;read.step(.01);
  assert.equal(read.status().page,3,'calendar must not advance the book');
  const real=JSON.stringify(storage),prior=writes;
  read.step(16.2,{debug:true});read.step(16.2,{debug:true});
  assert.equal(read.life.memory.spread,3,'two visible temporary page turns');
  assert.equal(read.status().page,3);
  read.step(.02);assert.equal(read.life.memory.spread,1);
  read.life.preview='sofaBook';read.step(16.2);read.life.preview='';read.step(16.2);
  assert.equal(writes,prior);assert.equal(JSON.stringify(storage),real,'preview seeped into saved page');
  assert.equal(fixture('sillRead').status().page,3);
  storage.memories={volume:1,spread:Apt.memoryBooks[1].spreads-1};
  const last=fixture();last.step(0);last.step(14.4);
  assert.equal(storage.memories.finished,true);assert.equal(last.status().book,Apt.memoryBooks[1].title);
  const next=fixture('sillRead');next.step(0);
  assert.equal(next.status().book,Apt.memoryBooks[2].title);assert.equal(next.status().page,1);

  const movie=fixture('sofaFilm');
  Object.assign(movie.life,{programme:'lantern',airTime:34.11,repeatTV:false});movie.step(0);
  assert.equal(movie.status().seconds,34);
  const episode=fixture('sofaPillow');
  Object.assign(episode.life,{programme:'plane',airTime:0,repeatTV:false});episode.step(0);
  assert.equal(episode.life.programme,'lantern');assert.equal(episode.life.airTime,34);
  Apt.airTV(episode.life,20.25);episode.step(.1);
  assert.equal(episode.life.programme,'orbit');assert.equal(episode.status().seconds,0);
  for(const programme of Object.keys(Apt.programmes)){
    Object.assign(movie.life,{programme,airTime:10.25});movie.step(.1);
    const resumed=fixture('sofaPillow');
    Object.assign(resumed.life,{programme:'plane',airTime:0,repeatTV:false});resumed.step(0);
    assert.equal(resumed.life.programme,programme);assert.equal(resumed.life.airTime,10);
  }
  const saved=JSON.stringify(storage);
  Object.assign(episode.life,{programme:'plane',airTime:33,repeatTV:true,preview:'sofaPillow'});
  episode.step(10,{debug:true});assert.equal(JSON.stringify(storage),saved);

  const game=fixture('deskPC');
  game.game.press();game.step(0);game.game.score=18;game.step(1);
  assert.equal(game.game.best,18);
  game.game.score=27;game.step(.2,{debug:true});game.step(.01);
  assert.equal(game.status().best,18,'preview records ignored');
  assert.equal(fixture('sillNS').game.best,18);
  assert.deepEqual(Object.keys(storage.memories).sort(),['best','finished','programme','seconds','spread','volume']);
  storage.memories={best:'15',programme:'unknown',seconds:-44,volume:Infinity,spread:NaN};
  const invalid=fixture();assert.equal(invalid.status().page,1);assert.equal(invalid.status().best,0);
  assert.equal(invalid.status().programme,'');
  for(const malformed of [['orbit'],{toString:0},'__proto__',null]){
    storage.memories.programme=malformed;
    assert.equal(fixture().status().programme,'','bad programme should not stop playback');
  }
  const store=Apt.homeStore;delete Apt.homeStore;
  const memory=fixture();memory.step(0);memory.step(14.45);assert.equal(memory.status().page,3);
  Apt.homeStore=store;storage.memories={};
  console.log('Bookmarks, volume changes, TV rollover, game records, preview isolation and memory-only fallback passed.');
}

function gestures(){
  const view=daily('studio'),cam=frame(view),turned=frame({...view,aim:[2,1,-.3]});
  const options={view,cam};
  function observe(frequency,alternate=false,debug=false){
    const a=fixture('sillView');
    a.life.plan=Apt.planMoments(a.life.scene,1491,640);
    let events=0,held=0,previous,first;
    for(let i=0;i<2600;i++){
      const current=alternate&&i%2===0?turned:cam;
      a.step(.1,{view,cam:current,frequency,debug});
      const ack=a.life.ack;
      if(ack){
        held+=.1;
        if(!previous){events++;first??=a.life.seconds}
      }
      previous=ack;
    }
    return {events,held,first};
  }
  const rare=observe('rare'),normal=observe('normal');
  assert.equal(rare.events,1);assert.ok(rare.first>=69&&rare.held<4.02);
  assert.equal(normal.events,1);assert.ok(normal.first>=31&&normal.first<rare.first);
  assert.equal(observe('off').events,0);
  assert.equal(observe('rare',true).events,0);
  assert.equal(observe('normal',false,true).events,0);
  const listen=fixture('sofaListen'),sofa=daily('living'),roomCam=frame(sofa);
  let raised=0;
  for(let i=0;i<1200;i++){
    listen.step(.1,{view:sofa,cam:roomCam,frequency:'normal'});
    if(listen.life.ack){
      assert.equal(Apt.headsetAt(listen.life).adjust,0,'wave during headphone adjustment');
      assert.equal(listen.life.ack.kind,'greeting');
      raised++;
    }
  }
  assert.ok(raised>30);
  const photo=fixture('sofaPhone');
  photo.life.scene={...photo.life.scene,snapshot:true};
  for(let i=0;i<1200;i++){
    photo.step(.1,{view:sofa,cam:roomCam,frequency:'normal'});
    assert.ok(!photo.life.ack,'interrupting her photo');
  }
  const a=fixture('sillView');
  for(let i=0;i<799&&!a.life.ack;i++)a.step(.1,options);
  assert.ok(a.life.ack);
  const yaw=a.life.ack.yaw;
  a.step(.1,{view,cam:turned});assert.equal(a.life.ack.yaw,yaw,'followed the camera');
  for(let i=0;i<7;i++)a.step(.1,{view,cam,frequency:'off'});
  assert.equal(a.life.ack,null);
  const meal=fixture('dine');meal.step(.2);assert.ok(meal.life.memory.tea);
  meal.step(.1,{frequency:'off'});assert.equal(meal.life.memory.tea,false);
  meal.step(.1,{debug:true});assert.equal(meal.life.memory.tea,false);
  console.log('Frequency, same-shot threshold, cooldown, off switch and fixed bearing passed.');
}

const xyz=(p,a=0)=>{const m=Apt.rotation(a,p[0],p[2]);m[13]=p[1];return m};
function objects(){
  const calendar={'2026-01-07':'newyear','2026-01-08':'winter','2026-03-01':'spring',
    '2026-06-01':'summer','2026-09-01':'autumn','2026-12-28':'winter','2026-12-29':'newyear'};
  for(const [d,key] of Object.entries(calendar))assert.equal(Apt.seasonAt(day(d)),key);
  const names=new Set();let count=0;
  Apt.buildMemories((id,fn)=>{
    assert.ok(!names.has(id));names.add(id);
    const b=new Apt.Batch();fn(b);
    assert.ok(b.data.length&&b.data.every(Number.isFinite),id);
    assert.ok(b.indices.every(i=>Number.isInteger(i)&&i>=0&&i<b.data.length/10));
    count+=b.indices.length/3;
  });
  assert.ok(count<150000);
  const drawn=[];
  const show=(id,m)=>{assert.ok(names.has(id));assert.ok(m.every(Number.isFinite),id);drawn.push(id)};
  const a=fixture();
  a.life.props.push({id:'book',model:Apt.rotation(.8)});
  for(const season of new Set(Object.values(calendar))){
    a.step(0,{season,debug:true});Apt.drawMemories(a.actor,show,xyz);
    assert.ok(drawn.includes('season-'+season)&&drawn.includes('pendant-'+season));
  }
  for(const season of Object.keys(Apt.festivals)){
    drawn.length=0;a.step(0,{season,debug:true});Apt.drawMemories(a.actor,show,xyz);
    assert.ok(drawn.includes('pendant-'+season)&&!drawn.some(id=>id.startsWith('season-')));
  }
  a.step(0,{season:'summer',debug:false});assert.equal(a.life.memory.season,'winter');
  a.life.memory.spread=21;drawn.length=0;
  Apt.drawMemories(a.actor,show,xyz);
  assert.equal(drawn.filter(s=>s.startsWith('folio-')).sort().join(','),'folio-3,folio-4,folio-4,folio-4');
  for(let i=0;i<=10;i++){
    drawn.length=0;
    a.life.transfer={fold:i/10,value:.52};
    Apt.showTraceBook(a.actor,(id,m)=>{assert.ok(m.every(Number.isFinite));drawn.push(id)},xyz,Apt.rotation(.169));
    assert.ok(drawn.includes('jacket-0')&&drawn.includes('back-0'),'cover lost while folding');
  }
  // Count real drawing operations through the same browser-independent API.
  const strokes=[];
  const draw=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{
    get(o,key){return o[key]||((...args)=>strokes.push([key,...args]))}
  });
  ctx.document={createElement(){return {getContext:()=>draw}}};
  const canvas=Apt.wallpaper(a.actor);
  assert.equal(canvas.width,960);assert.ok(strokes.length>2200);
  assert.equal(Apt.wallpaper(a.actor),null,'redrew idle display');
  a.life.minute=685;assert.equal(Apt.wallpaper(a.actor),canvas);
  a.life.scene=Apt.activities.deskPC;a.game.press();assert.equal(Apt.wallpaper(a.actor),undefined);
  a.game.stop();assert.equal(Apt.wallpaper(a.actor),canvas);
  a.life.screen='study';assert.equal(Apt.wallpaper(a.actor),undefined);
  a.life.screen='';assert.equal(Apt.wallpaper(a.actor),canvas);
  for(const season of Object.keys(Apt.festivals))for(const minute of [800,1020,1200]){
    a.life.minute=minute;a.life.memory.season=season;strokes.length=0;
    assert.equal(Apt.wallpaper(a.actor),canvas);assert.ok(strokes.length>2200);
    assert.equal(Apt.wallpaper(a.actor),null,'festival redrew unchanged monitor');
  }
  console.log(names.size+' cached models, '+count+' triangles. Closed covers, pendants and monitor restoration passed.');
}

function motion(){
  const home=Apt.household(room,walk,time,1034),life=hero.life;
  const memories=Apt.homeMemories(hero),dt=1/30;
  home.setTracePreview(true);life.debug=true;
  let waveFrames=0,count=0;
  const initial=JSON.stringify(storage.memories);
  for(const key of Object.keys(Apt.closeUps).filter(k=>Apt.closeUps[k].memory)){
    home.inspect(key);life.seconds=0;
    const view=Apt.closeUpView(key,hero);
    const views=[frame(view),frame(view,9/19)];
    let previous,smiled=false,peak=0;
    for(let i=0;i<124;i++){
      home.advance(dt);memories.update(dt,{cam:views[0],view,debug:true});
      const f=pose();
      const actor=Apt.rotation(hero.yaw,hero.x,hero.z),m=life.moment;
      const focus=Apt.closeUps[key].focus||transform(actor,at(f,'Head'));
      for(const {vp} of views){
        const p=transform(vp,focus),d=vp[3]*focus[0]+vp[7]*focus[1]+vp[11]*focus[2]+vp[15];
        assert.ok(d>0&&Math.abs(p[0])<d&&Math.abs(p[1])<d,key+' outside shot');
      }
      smiled||=m.smile>.57;
      if(m.ack)peak=Math.max(peak,m.ack.look);
      if(m.wave){
        const wr=at(f,'Hand.R'),elbow=at(f,'Forearm.R'),base=at(f,'Middle1.R');
        const flex=dot(unit(sub(wr,elbow)),unit(sub(base,wr)));
        assert.ok(flex>.72,'bent wrist '+key+' '+flex);
        if(m.wave.lift>.99){
          assert.ok(wr[1]>elbow[1]+.132,'hand below elbow');
          assert.ok(at(f,'Middle3.R')[1]>wr[1]+.073,'palm did not open');
          waveFrames++;
        }
      }
      if(m.ack&&previous)for(const n of ['Head','Neck','Hand.R','UpperArm.R','Forearm.R','Index2.R','Thumb3.R']){
        const turn=angle(bone(previous,n),bone(f,n));
        assert.ok(turn<.35,key+' '+n+' turn '+turn+' frame '+i);
      }
      for(const [j,parent,...pivot] of order)if(parent>=0){
        const x=transform(f.subarray(j),pivot),y=transform(f.subarray(parent),pivot);
        assert.ok(Math.hypot(...sub(x,y))<.00003,key+' disconnected joint '+j);
      }
      previous=f;count++;
    }
    if(['greeting','glance','goodnight'].includes(key))assert.ok(smiled&&peak>.99,key);
  }
  assert.ok(waveFrames>49);
  // The camera in the doorway is much farther to her right than the
  // portrait lens. Check the raised palm in the projected plane of her face.
  home.inspect('greeting');
  const station=daily('studio'),cam=frame(station);
  let samples=0;
  for(let i=0;i<113;i++){
    home.advance(dt);memories.update(dt,{cam,view:station,debug:true});
    const f=pose(),actor=Apt.rotation(hero.yaw,hero.x,hero.z);
    if((life.moment.wave?.lift??0)<.9)continue;
    const project=n=>transform(cam.view,transform(actor,at(f,n)));
    const head=project('Head'),palm=project('Middle1.R');
    assert.ok(Math.abs(palm[0]*head[2]/palm[2]-head[0])>.15,'wave crossed her face');
    samples++;
  }
  assert.ok(samples>25);
  assert.equal(JSON.stringify(storage.memories),initial);
  console.log(count+' poses, '+waveFrames+' open-palm samples, '+samples+' doorway samples, both camera aspects, joint continuity and smiles passed.');
}

function bedtime(){
  const view=daily('bed'),cam=frame(view);
  for(const frequency of ['off','rare']){
    const salt=10349,today=day('2026-12-28'),night=Apt.routine(today,salt).find(e=>e.id==='sleep');
    time.set(night.at-1.4);
    const home=Apt.household(room,walk,time,salt),life=hero.life,controller=Apt.homeMemories(hero);
    let waved=false,rested=false;
    for(let i=0;i<1800;i++){
      time.time+=.4/30;home.advance(1/30);controller.update(1/30,{cam,view,frequency});
      if(life.phase==='goodnight'&&life.ack?.t>1.28)waved=true;
      if(life.scene.id==='sleep'&&life.phase==='stay'&&life.blackout>.94){rested=true;break}
    }
    assert.equal(waved,frequency!=='off','bedtime wave eligibility');
    assert.ok(rested,'failed to settle after bedtime');
  }
  console.log('A real midnight route reached sleep with and without a wave.');
}
progress();gestures();objects();motion();bedtime();

