// Headless, dependency-free checks for companion.html. No live requests.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const env={setTimeout,clearTimeout,AbortController,navigator:{onLine:true}};
const src=['geometry','form','fittings','garden','workstation','game-room','apartment','posters','wall-gallery','arcade','walk','gait','minato','daylight',
  'climate','activities','departures','routes','routine','calendar','action-cues','home-moments','home-life','home-tv','meals','home-kitchen','home-pantry','home-study','home-focus','home-laptop','home-comfort','home-drinks','home-snacks','home-contact','home-hands','home-reading','home-soda','home-touch','home-wrists','rig-space','satchel','home-rig','miki','home-views','free-camera',
  'home-cues','home-mix','cloth-pattern','cloth-form','cloth'].map(f=>require('../tools/project.cjs').source(f)).join('\n');
const Apt=vm.runInNewContext(src+'\nApt',env);
const room=Apt.apartment(true),walk=Apt.walk(room),hero=walk.hero;
const now=new Date('2026-12-26T01:28:42Z');
const snapshot={stamp:now.getTime()/60000,weather:{cloud:.5,rain:.47,wind:.26,snow:0,temp:4,mist:.13},source:'test'};
const time=Apt.homeTime(Apt.clock(),snapshot,now,1027);
const date=t=>Date.parse(t)/60000;
const nearly=(a,b,d=.00001)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
function clockTests(){
  assert.equal(time.duration,60);
  assert.equal(time.date.getUTCHours(),10);
  assert.equal(time.date.getUTCMinutes(),28);
  assert.equal(time.weather.rain,.47);
  const offline=Apt.homeTime(Apt.clock(),null,now);
  assert.equal(offline.date.getUTCHours(),now.getHours());
  nearly(offline.astro.phase,time.astro.phase);
  for(const offset of [-720,-480,-300,0,330,480,540,765,840]){
    const local=new Date(now);
    local.getTimezoneOffset=()=>-offset;
    const env=Apt.homeTime(Apt.clock(),null,local);
    nearly(env.astro.phase,time.astro.phase);
    nearly(env.astro.lit,time.astro.lit);
    const midnight=Math.floor(env.time/1440)*1440;
    env.set(midnight);
    assert.ok(env.astro.sun[1]<-.45,'offline midnight at UTC offset '+offset);
    env.set(midnight+720);
    assert.ok(env.astro.sun[1]>.45,'offline noon at UTC offset '+offset);
  }
  for(const n of [60,120,240]){
    time.setDuration(n);
    time.set(time.start);
    time.advance(n*60);
    nearly(time.time,time.start+1440);
  }
  time.setDuration(12);assert.equal(time.duration,240);
  time.setDuration(60);
  time.set(time.start);time.paused=true;time.advance(600);
  assert.equal(time.time,time.start);time.paused=false;
  // National Astronomical Observatory of Japan, December 2026 (times in UT).
  for(const [when,lit] of [['09T00:52',0],['17T05:42',.5],['24T01:28',1],['30T18:59',.5]]){
    const a=Apt.ephemeris(date('2026-12-'+when+'Z'));
    nearly(a.lit,lit,.004);
  }
  const midnight=date('2026-12-26T00:00:00+09:00');
  for(const [k,minute] of [['sun',409],['sun',994],['moon',523],['moon',1148]]){
    const elevation=t=>Apt.ephemeris(midnight+t)[k][1]+.0145;
    assert.ok(elevation(minute-4)*elevation(minute+4)<0,k+' horizon time');
  }
  let winter=0,summer=0,wet=0;
  for(let day=0;day<730;day++){
    const t=time.start+day*1440;
    const m=new Date(t*60000).getUTCMonth();
    for(let minute=0;minute<1440;minute+=60){
      const w=time.weatherAt(t+minute);
      assert.ok(w.cloud>=0&&w.cloud<=1&&w.rain>=0&&w.snow>=0&&Number.isFinite(w.temp));
      if(w.rain>.12)wet++;
      if(w.snow>.02){if(m>=4&&m<10)summer++;else winter++}
    }
    const a=time.weatherAt(t),b=time.weatherAt(t+.001);
    for(const k of ['rain','snow','cloud','mist'])nearly(a[k],b[k],.001);
  }
  assert.ok(winter>0&&wet>0&&summer===0);
  for(const k of ['rain','snow','mist']){
    time.setWeather(k);assert.ok(time.weather[k]>.55);
  }
  time.setWeather('auto');assert.equal(time.weather.rain,.47);
  console.log('Tokyo time, offline wall time, three day lengths, lunar phases, horizon events and weather passed.');
}

function weatherControls(){
  const env=Apt.homeTime(Apt.clock(),snapshot,now,42);
  env.paused=true;
  for(const [kind,names,levels] of [
    ['rain',['小雨','中雨','大雨'],['lightRain','rain','heavyRain']],
    ['snow',['小雪','中雪','大雪'],['lightSnow','snow','heavySnow']]
  ]){
    let last=0;
    for(const [index,level] of levels.entries()){
      const drift=env.windTravel,t=env.seconds;
      env.setWeather(level);
      const w=env.weather;
      assert.equal(w.name,names[index]);
      assert.ok(w[kind]>last&&w[kind]<=1);
      assert.equal(w[kind==='rain'?'snow':'rain'],0);
      last=w[kind];
      // A new wind speed changes only future displacement, even while paused.
      assert.equal(env.windTravel,drift);
      env.advance(1/30);
      nearly(env.windTravel,drift+w.wind/30);
      nearly(env.seconds,t+1/30);
      const before=env.windTravel;
      env.set(env.time+1440);
      assert.equal(env.windTravel,before);
      nearly(env.seconds,t+1/30);
    }
  }
  const seconds=env.seconds;
  env.advance(2);
  assert.ok(env.seconds-seconds<.1);
  env.setMoon(2);
  const tilt=env.astro.moonlight;
  env.set(env.time+360);
  assert.ok(Apt.dot(tilt,env.astro.moonlight)<.999);
  env.setMoon(null);assert.equal(env.astro.moonlight,env.astro.sun);
  console.log('Three rain and snow levels, accumulated wind, continuous seeks and lunar tilt passed.');
}
async function networkTests(){
  env.fetch=async url=>{
    assert.ok(url.startsWith('https://api.open-meteo.com/')||url.startsWith('https://www.jma.go.jp/'));
    assert.ok(!url.includes('geolocation'));
    if(url.endsWith('latest_time.txt'))return {ok:true,text:()=>Promise.resolve('2026-12-26T10:10:00+09:00')};
    if(url.includes('amedas/data/map'))return {ok:true,json:async()=>({'44132':{temp:[5.9,0],wind:[3.2,0],precipitation10m:[.5,0]}})};
    return {ok:true,json:async()=>({current:{time:1798247700,weather_code:2,temperature_2m:6.8,wind_speed_10m:17,precipitation:0,cloud_cover:82}})};
  };
  let r=await Apt.tokyoNow();
  assert.equal(r.weather.temp,5.9);
  assert.ok(r.weather.rain>0);
  const get=env.fetch;
  for(const offline of ['open-meteo','jma.go.jp']){
    env.fetch=async url=>url.includes(offline)?{ok:false,status:503}:get(url);
    assert.ok((await Apt.tokyoNow()).source);
  }
  env.fetch=async()=>({ok:true,json:async()=>({}),text:async()=>''});
  assert.equal(await Apt.tokyoNow(),null);
  env.fetch=async(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout'))));
  assert.equal(await Apt.tokyoNow(15),null);
  env.navigator.onLine=false;
  assert.equal(await Apt.tokyoNow(),null);
  console.log('Startup observation, partial data, malformed responses, timeout and offline fallback passed.');
}
const raw=fs.readFileSync(path.resolve(root,'assets/miki/Miki-LOD2.glb'));
const length=raw.readUInt32LE(12),model=JSON.parse(raw.toString('utf8',20,20+length));
const skin=model.skins[0],names=skin.joints.map(i=>model.nodes[i].name),order=[],stride=names.length*16;
const slot=n=>names.indexOf(n);
function visit(node,parent,origin){
  const joint=skin.joints.indexOf(node);
  if(joint<0)return;
  const data=model.nodes[node],p=Apt.add(origin,data.translation||[0,0,0]);
  order.push([16*joint,parent,...p]);
  for(const child of data.children||[])visit(child,joint*16,p);
}
visit(skin.skeleton??skin.joints[0],-1,[0,0,0]);
const clips={};
for(const key of ['tide','walk']){
  const {frames,view}=model.animations.find(a=>a.extras?.[key]).extras[key];
  const data=model.bufferViews[view];
  const matrices=new Float32Array(raw.buffer,raw.byteOffset+28+length+data.byteOffset,frames*stride);
  clips[key]={frames,matrices,original:matrices};
}
Apt.relaxMotion(clips,order,slot);
const seatPose=Apt.seatRig(order,slot),homePose=Apt.homeRig(order,slot);
const restBraid=Apt.restBraid(order,slot),loadPads=Apt.pressureRig(order,slot);
const bind=new Map(order.map(([i,parent,...xyz])=>[i,xyz]));
function poseFrame(dt=1/30,tide=0){
  const frame=clips.tide.matrices.slice(tide*stride,(tide+1)*stride),{life,seat}=hero;
  if(seat)seatPose(frame,seat,life.seconds);
  homePose(frame,hero);
  restBraid(frame,hero);
  const actor=Apt.rotation(hero.yaw,hero.x,hero.z);
  loadPads(frame,actor,hero,dt);
  return {frame,actor};
}
function poseCheck(){
  const {life}=hero,{frame}=poseFrame();
  assert.ok(life.pressure.every(Number.isFinite));
  for(let j=2;j<life.pressure.length;j+=4)assert.ok(life.pressure[j]>=0&&life.pressure[j]<.078);
  for(const [i,parent,...pivot] of order){
    const a=Apt.transform(frame.subarray(i),pivot);
    if(parent>=0){
      const b=Apt.transform(frame.subarray(parent),pivot);
      const gap=Math.hypot(...Apt.sub(a,b));
      assert.ok(gap<.00002,life.scene.id+' disconnected '+names[i/16]+' ('+gap+')');
    }
  }
  for(const p of life.props)assert.ok(p.model.every(Number.isFinite));
  const v=Apt.views.find(v=>v.id===Apt.viewFor(life));
  assert.ok(v);
  for(const aspect of [9/16,16/9])assert.ok(Apt.fixedView(v,aspect).vp.every(Number.isFinite));
}
function dailyLook(){
  const events={};
  const canvas={clientHeight:540,clientWidth:960,setPointerCapture(){},addEventListener(k,fn){events[k]=fn}};
  let daily;
  const look=Apt.fixedLook(canvas,()=>daily);
  const angles=v=>{
    const [x,y,z]=Apt.sub(v.aim,v.eye);
    return [Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z))];
  };
  const pointer={isPrimary:true,button:0,pointerId:1,clientX:460,clientY:270};
  for(const v of [...Apt.dailyViews,...Apt.views]){
    daily=v;
    const [a,b]=angles(v);
    events.pointerdown(pointer);
    assert.ok(look.dragging);
    for(const s of [1,-1]){
      events.pointermove({...pointer,clientX:460+s*750,clientY:270-s*250});
      const turned=look.pose(v),[yaw,pitch]=angles(turned);
      assert.equal(turned.eye,v.eye);
      assert.equal(turned.fov,v.fov);
      const limit=s>0&&v.id==='sill'?60:s<0&&v.id==='bed'?64:26;
      nearly(Math.atan2(Math.sin(yaw-a),Math.cos(yaw-a)),s*limit*Math.PI/180);
      nearly(pitch-b,(s>0?15:-18)*Math.PI/180);
    }
    events.pointercancel(pointer);
    assert.ok(!look.dragging);
    const entry=look.pose(v),saved=look.angles;
    daily=null;
    assert.equal(look.key({key:'ArrowRight',shiftKey:true}),false);
    look.reset();
    assert.equal(look.pose(v),v);
    daily=v;
    assert.deepEqual(look.pose(v),entry);
    look.key({code:'KeyR'});
    assert.equal(look.pose(v),v);
    look.restore(saved);
    assert.deepEqual(look.pose(v),entry);
    look.restore();
    assert.equal(look.pose(v),v);
  }
  for(const [id,sign,phone,wide] of [['sill',1,66,60],['bed',-1,72,64]]){
    daily=Apt.dailyViews.find(v=>v.id===id);
    const key=dir=>look.key({key:dir>0?'ArrowRight':'ArrowLeft',shiftKey:true});
    const heading=()=>angles(look.pose(daily))[0];
    const from=base=>Math.atan2(Math.sin(heading()-base),Math.cos(heading()-base))*180/Math.PI;
    canvas.clientWidth=249;
    const start=heading();
    for(let i=0;i<90;i++)key(sign);
    nearly(from(start),sign*phone);
    key(-sign);nearly(from(start),sign*(phone-1));
    canvas.clientWidth=960;
    nearly(from(angles(daily)[0]),sign*wide);
    look.reset();
  }
}
function debugMode(){
  assert.equal(Apt.views.length,15);
  assert.deepEqual(Array.from(Apt.dailyViews,v=>v.id),['kitchen','sofa','living','studio','sill','bed']);
  dailyLook();
  const original=time.astro;
  for(let i=0;i<8;i++){
    time.setMoon(i);
    nearly(time.astro.phase,i/8);
    const {moon,moonlight,lit}=time.astro;
    nearly(Math.hypot(...moonlight),1);
    nearly(Apt.dot(moon,moonlight),1-2*lit);
    nearly(time.astro.lit,(1-Math.cos(i*Math.PI/4))/2);
    assert.equal(time.astro.name,Apt.moonNames[i]);
    assert.ok(time.astro.moon[1]>0);
  }
  time.setMoon(null);nearly(time.astro.phase,original.phase);
  nearly(time.astro.moon[0],original.moon[0]);
  const canvas={addEventListener(){}};
  const free=Apt.freeCamera(canvas);
  for(const v of [...Apt.views,...Apt.dailyViews]){
    const old=v.eye.slice();
    free.reset(v);
    const a=Apt.fixedView(v,1.6),b=Apt.fixedView(free.pose(),1.6);
    a.vp.forEach((x,i)=>nearly(x,b.vp[i]));
    free.key({code:'KeyW',type:'keydown'});free.advance(.06);
    nearly(Math.hypot(...Apt.sub(old,free.pose().eye)),.06*1.28);
    v.eye.forEach((x,i)=>nearly(old[i],x));
    free.reset();free.advance(.06);
    const restored=Apt.fixedView(free.pose(),1.6);
    a.vp.forEach((x,i)=>nearly(x,restored.vp[i]));
    free.reset(null);assert.ok(!free.active);
  }
  const home=Apt.household(room,walk,time,4662);
  const start=time.time,midnight=(Math.floor(start/1440)+1)*1440;
  time.set(midnight-1);time.paused=true;time.setWeather('snow');time.setMoon(3);
  home.jump();
  for(let i=0;i<55;i++){
    if(i%3===1)home.preview('sillRead');
    const before=time.time,next=home.skipTarget();
    assert.ok(next.at>before);
    home.skip();time.advance(1);
    assert.equal(time.time,next.at);
    assert.equal(home.life.scene.id,next.id);
    assert.equal(home.life.preview,'');
    assert.ok(time.paused&&time.weather.snow>.5&&time.phaseOverride===3);
    if(!i)assert.ok(time.time>midnight&&home.life.scene.id==='sleep');
  }
  const expected={dine:'kitchen',window:'kitchen',floor:'kitchen',fridge:'living',sofaFilm:'sofa',
    sofaFilmSide:'living',sofaBook:'living',sillRead:'studio',napSide:'studio',deskPC:'sill',sleep:'bed'};
  for(const id of Object.keys(Apt.activities)){
    home.jump(id);
    const target=Apt.dailyViewFor(home.life);
    if(!target)assert.ok(['hall','outside','private'].includes(home.life.room));
    else{
      const v=Apt.dailyViews.find(v=>v.id===target);
      if(['kitchen','living'].includes(home.life.room))assert.ok(['kitchen','living'].includes(v.room));
      else assert.equal(v.room,home.life.room);
    }
    if(expected[id])assert.equal(target,expected[id],id);
  }
  time.set(start);time.paused=false;time.setWeather('auto');time.setMoon(null);
  console.log('Daily and original cameras, free movement, 8 phases and 55 paused agenda skips passed.');
}
function pathsAndPoses(){
  const controller=Apt.household(room,walk,time,522),{life,spots,paths}=controller;
  for(const a of Object.values(spots))for(const b of Object.values(spots)){
    let prev=a;
    const route=paths.plan(a,b);
    assert.ok(route,'missing route '+a.name+' -> '+b.name);
    for(const next of route){assert.ok(paths.clear(prev,next));prev=next}
    assert.equal(prev,b);
  }
  const visits=new Set();
  for(const [key,scene] of Object.entries(Apt.activities)){
    const cut=life.cutId;
    controller.preview(key,true);
    assert.equal(life.cutId,cut+1,'preview should discard the previous pose');
    assert.equal(hero.seat,null);
    assert.equal(hero.action,'free');
    const phases=new Set();
    for(let i=0;i<1100;i++){
      const d=controller.advance(1/30);
      hero.walkPhase=d>0?(hero.walkPhase||0)+d*30/.95:null;
      if(life.scene.id!==key&&!life.preview)break;
      phases.add(life.phase);
      if(i%15===0||life.phase==='stay'&&life.age<2.6&&i%3===0)poseCheck();
      if(life.phase==='outside')assert.ok(life.hidden&&life.away&&!life.entry);
      if(life.phase==='private'&&life.age>1.1){
        assert.ok(life.private&&life.hidden);
        assert.ok(life.doors.slice(2).every(n=>n===0));
      }
      if(life.phase==='stay'&&life.age>4){
        assert.ok(life.weight>.99);
        if(scene.lying)assert.equal(hero.action,'lying');
        if(key==='sleep')assert.equal(life.blackout,1);
        if(scene.prop)assert.ok(life.props.some(p=>p.id===scene.prop),key+' missing prop');
        if(scene.screen)assert.equal(life.screen,scene.screen);
        if(key==='soda')assert.ok(life.sip>.86&&life.carry===1);
        if(key==='fridge')assert.equal(life.fridge,1);
        break;
      }
    }
    if(key==='out')assert.ok(['open','outside','return'].every(k=>phases.has(k)));
    else assert.ok(phases.has(scene.pose==='private'?'private':'stay'),key+' stalled');
    visits.add(key);
  }
  assert.equal(visits.size,Object.keys(Apt.activities).length);
  console.log('All ordered routes, '+visits.size+' action entrances, skeleton linkage, props, sleep, private doors and outings passed.');
}
function upperBody(){
  const {sub,unit,dot,transform}=Apt;
  const controller=Apt.household(room,walk,time,1729),{life}=controller;
  const distance=(a,b)=>Math.hypot(...sub(a,b));
  const rotationGap=(a,b)=>{
    let trace=0;
    for(const i of [0,1,2,4,5,6,8,9,10])trace+=a[i]*b[i];
    return Math.acos(Apt.clamp((trace-1)/2,-1,1));
  };
  let frames=0,atLips=false,scooped=false;
  for(const id of ['reach','sway','shoulder','dine']){
    // Keep the original low, liquid scoop and lip tolerance as a baseline.
    controller.jump(id,'',id==='dine'?'soup':'');
    life.age=life.weight=0;
    let previous;
    const step=()=>{
      const {frame,actor}=poseFrame();
      const bone=name=>frame.subarray(slot(name)*16,slot(name)*16+16);
      const at=name=>transform(actor,transform(bone(name),bind.get(slot(name)*16)));
      for(const side of ['.R','.L']){
        const j=n=>bone(n+side);
        for(const part of ['UpperArm','Elbow','Forearm','Hand']){
          const m=j(part);
          if(previous)assert.ok(rotationGap(m,previous(part+side))<.36,id+' '+part+side+' flipped at '+life.age);
        }
        for(const part of ['UpperArm','Forearm'])
          assert.ok(rotationGap(j(part),j('Elbow'))<1.45,id+' sleeve twisted at elbow');
        const wrist=at('Hand'+side),fingers=sub(at('Middle1'+side),wrist),forearm=sub(wrist,at('Forearm'+side));
        const minCos=id==='dine'&&life.weight>.99?.88:.56;
        assert.ok(dot(unit(fingers),unit(forearm))>minCos,id+' wrist bent back '+side+' at '+life.age);
      }
      if(id==='dine'&&life.weight>.99){
        const spoon=life.props.find(p=>p.id==='spoon').model;
        const grip=transform(spoon,[0,0,-.018]);
        assert.ok(distance(grip,at('Index2.R'))<.032&&distance(grip,at('Thumb3.R'))<.022,'spoon left grip');
        const lip=transform(actor,transform(bone('Head'),[0,1.357,.098]));
        atLips||=distance(transform(spoon,[0,0,.117]),lip)<.014;
        const bowl=transform(spoon,[0,0,.085]);
        scooped||=distance(bowl,Apt.plate)<.09&&bowl[1]<.856;
        for(const name of ['Index3.L','Middle3.L','Ring3.L','Little3.L'])
          assert.ok(at(name)[1]>.777,'resting fingers below tabletop');
      }
      previous=bone;
      frames++;
    };
    for(let i=0;i<450;i++){controller.advance(1/30);step()}
    // Exit at peak extension, where the bind and target directions oppose.
    if(id!=='dine'){
      previous=null;life.phase='finish';life.gestureStart=id==='shoulder'?2.7:4.1;
      for(let i=0;i<=56;i++){
        life.age=i/30;
        const t=i/56;
        life.weight=1-t*t*(3-2*t);
        step();
      }
    }
  }
  assert.ok(atLips&&scooped,'spoon missed dish or mouth');
  console.log(frames+' upper-body samples passed for sleeve rotation, palm alignment and spoon contact.');
}
function contacts(){
  const controller=Apt.household(room,walk,time,6109),{life}=controller;
  const distance=(a,b)=>Math.hypot(...Apt.sub(a,b));
  // Shortest distance of two finite segments, in metres.
  const gap=(a,b,c,d)=>{
    const {add,sub,mul,dot,clamp}=Apt;
    const r=sub(a,c),u=sub(b,a),v=sub(d,c);
    const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,r),E=dot(v,r);
    const det=A*C-B*B;
    const x=det>1e-10?clamp((B*E-C*D)/det):0;
    const y=clamp((E+B*x)/C);
    return distance(add(a,mul(u,clamp((B*y-D)/A))),add(c,mul(v,y)));
  };
  const joints=()=>{
    const {actor,frame}=poseFrame();
    return name=>{
      const i=slot(name)*16;
      return Apt.transform(actor,Apt.transform(frame.subarray(i),bind.get(i)));
    };
  };
  let frames=0;
  for(const id of ['sofaProne','sofaNSProne','sofaSide','sofaFilmSide','sofaPadSide','sillSide','napSide']){
    controller.jump(id);
    const side=life.scene.spot==='sofa'?'.R':'.L';
    for(let i=0;i<=100;i++){
      life.weight=i/100;
      const p=joints(),chest=p('UpperChest'),hip=p('Hips');
      const elbow=p('Forearm'+side),hand=p('Hand'+side);
      assert.ok(gap(elbow,hand,hip,chest)>.079,id+' forearm inside chest at '+i);
      if(life.scene.side){
        // Spaced knees alone can still leave the two calves crossing.
        const left=p('Shin.L'),right=p('Shin.R');
        assert.ok(gap(left,p('Foot.L'),right,p('Foot.R'))>.058,id+' crossed shins at '+i);
        assert.ok(gap(p('Thigh.L'),left,p('Thigh.R'),right)>.11,id+' overlapping thighs at '+i);
      }
      if(life.scene.spot==='sofa')assert.ok(p('Forearm.L')[0]<4.307,id+' elbow behind cushion at '+i);
      for(const s of ['.R','.L']){
        assert.ok(p('Forearm'+s)[1]>hero.seat.place.seat+.019,id+' elbow inside pad at '+i);
      }
      if(i===100){
        assert.ok(life.pressure[2]>.018&&life.pressure[6]>.012);
        const prop=life.props[0];
        if(prop)for(const s of ['.R','.L']){
          const m=prop.model,dist=distance(m.slice(12,15),p('Hand'+s));
          assert.ok(dist<(prop.id==='book'?.225:prop.id==='console'?.19:prop.id==='pad'?.16:.124),
            id+' wrist lost '+prop.id);
        }
      }
      frames++;
    }
  }
  // A normal release leaves a short-lived depression. A preview cut clears it.
  controller.jump('sofaBook');joints();
  const loaded=life.pressure[2];
  assert.ok(loaded>.02);
  hero.seat.down=0;joints();
  assert.ok(life.pressure[2]>0&&life.pressure[2]<loaded);
  for(let i=0;i<22;i++)joints();
  assert.ok(life.pressure[2]<.0001);
  controller.jump('sleep');joints();assert.ok(life.pressure[2]>.02);
  controller.jump('window');joints();assert.equal(life.pressure[2],0);
  controller.jump('shoulder');
  let prev;
  for(let i=0;i<442;i++){
    controller.advance(1/30);
    const p=joints(),a=p('Forearm.L'),b=p('Hand.L'),c=p('Forearm.R'),d=p('Hand.R');
    assert.ok(gap(a,b,c,d)>.078,'arms crossed during shoulder stretch');
    const tips=[p('Thumb3.L'),p('Thumb3.R')];
    if(prev)for(let j=0;j<2;j++)assert.ok(distance(prev[j],tips[j])<.061,'wrist jumped');
    prev=tips;frames++;
  }
  controller.jump('soda');
  let held=false;
  for(let i=0;i<240&&life.phase==='take';i++){
    controller.advance(1/30);
    const p=joints(),can=life.props.find(q=>q.id==='can');
    if(can){
      const at=can.model.slice(12,15);
      if(!held)assert.ok(distance(at,Apt.coldCan)<.004,'can jumped at pickup');
      assert.ok(distance(at,p('Hand.L'))<.082,'drink detached from left palm');
      held=true;
    }
    if(life.fridge>.02){
      const angle=1.518*life.fridge;
      const handle=[4.439+.407*Math.cos(angle)-.067*Math.sin(angle),1.219,
        3.983-.407*Math.sin(angle)-.067*Math.cos(angle)];
      assert.ok(distance(p('Middle2.R'),handle)<.06,'right hand left the rail');
    }
    frames++;
  }
  assert.ok(held&&life.carry===1&&life.fridge===0);
  // The face, both hands and the page must agree even at the farthest
  // point in a turn. A shin or arm target can move while the reader holds
  // the book. Use the prop's final matrix, after wrist corrections.
  for(const id of ['sofaBook','sillRead','sofaProne','sofaNS','sillNS','sofaNSProne',
      'sofaBack','sofaPhone','sofaSide','sillPhone','sillSide','text']){
    controller.jump(id);
    const book=life.scene.prop==='book';
    const count=book?108:18;
    let prev,seen=false;
    for(let i=0;i<count;i++){
      life.age=(book?11.55:4.28)+i/30;
      life.seconds+=1/30;
      const {actor,frame}=poseFrame(),item=life.props[0];
      const face=frame.subarray(16*slot('Head'));
      const origin=Apt.transform(actor,Apt.transform(face,[0,1.413,.064]));
      const view=Apt.transform(actor,Apt.transform(face,[0,0,1],0),0);
      const target=item.model.slice(12,15),diff=Apt.sub(target,origin);
      const direction=Apt.unit(diff);
      assert.ok(Apt.dot(direction,view)>.94,id+' looking away from device');
      assert.ok(Math.hypot(...diff)>.204,id+' held too close to face');
      if(prev)assert.ok(distance(prev,target)<.019,id+' prop jumped');
      if(life.props.some(p=>p.id==='page'))seen=true;
      prev=target;frames++;
    }
    assert.equal(seen,book);
  }
  console.log(frames+' contact and gaze samples passed for rolls, grips, reading, fridge and foam recovery.');
}
function attribute(i){
  const a=model.accessors[i],v=model.bufferViews[a.bufferView];
  const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(raw.buffer,raw.byteOffset+28+length+v.byteOffset+(a.byteOffset||0),
    a.count*({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]));
}
function jawline(){
  const {add,mul,sub,transform}=Apt;
  const controller=Apt.household(room,walk,time,1066);
  const attrs=model.meshes.find(m=>m.name==='Face • Skin').primitives[0].attributes;
  const positions=attribute(attrs.POSITION);
  const joints=attribute(attrs.JOINTS_0).slice(),weights=attribute(attrs.WEIGHTS_0).slice();
  const original=weights.slice();
  Apt.supportJaw({positions,joints,weights},slot);
  const rim=[];
  for(let i=0,j=0;i<positions.length;i+=3,j+=4){
    const x=Math.abs(positions[i]),y=positions[i+1],z=positions[i+2];
    nearly(weights[j]+weights[j+1]+weights[j+2]+weights[j+3],1);
    if(y<=1.305||y>1.38){
      for(let k=j;k<j+4;k++)assert.equal(weights[k],original[k],'changed collar or upper face');
    }
    if(y>1.321&&y<1.342&&z>.029&&z+.6*x>.057)rim.push([j,Array.from(positions.subarray(i,i+3))]);
  }
  assert.ok(rim.length>500);
  const poses=['text','sofaPhone','sillSide','sofaBack','reach','shoulder','dine','sofaProne','deskPC'];
  for(const id of poses){
    controller.jump(id);
    for(const t of [1.2,2.3,4.2,6.5]){
      controller.life.age=controller.life.seconds=t;
      const {frame}=poseFrame(),head=frame.subarray(16*slot('Head'));
      for(const [j,p] of rim){
        let posed=[0,0,0];
        for(let k=j;k<j+4;k++)if(weights[k])
          posed=add(posed,mul(transform(frame.subarray(16*joints[k]),p),weights[k]));
        assert.ok(Math.hypot(...sub(posed,transform(head,p)))<.0005,id+' chin pulled into throat');
      }
    }
  }
  console.log(rim.length+' jaw vertices tracked the head across '+poses.length+' activities.');
}
function fingerSurface(){
  const {add,mul,transform}=Apt;
  // Check the actual skinned vertices. The distal bone is a pivot inside
  // the finger, several millimetres away from the contact surface.
  const vertices=new Map();
  const attrs=model.meshes.find(m=>m.name==='Porcelain').primitives[0].attributes;
  const xyz=attribute(attrs.POSITION),joints=attribute(attrs.JOINTS_0),weights=attribute(attrs.WEIGHTS_0);
  for(let i=0;i<xyz.length/3;i++){
    const bone=names[joints[i*4]];
    if(!/^(Thumb|Index|Middle|Ring|Little)3\./.test(bone))continue;
    if(!vertices.has(bone))vertices.set(bone,[]);
    vertices.get(bone).push([Array.from(xyz.subarray(i*3,i*3+3)),i*4]);
  }
  return (frame,actor,label)=>vertices.get(label).map(([p,k])=>{
    let v=[0,0,0];
    for(let j=k;j<k+4&&weights[j];j++)
      v=add(v,mul(transform(frame.subarray(16*joints[j]),p),weights[j]));
    return transform(actor,v);
  });
}

// Track extension AND rotation relative to the moving forearm. A palm can
// point along the sleeve while still flipping through 180 degrees.
function wristsAndSounds(){
  const {transform,sub,dot,unit,times}=Apt;
  const controller=Apt.household(room,walk,time,1066),{life}=controller;
  const bank=vm.runInNewContext(require('../tools/project.cjs').source('home-soundbank')+'\nApt.soundBank',{Apt:{}});
  assert.equal(Buffer.from(bank.mp3,'base64').toString('ascii',0,3),'ID3');
  let end=0;
  for(const [start,count] of Object.values(bank.index)){
    assert.ok(start>end&&count>0&&start+count<bank.length);
    end=start+count;
  }
  const cue=Apt.homeCues(Apt.seed(3471)),counts={};
  const tip=fingerSurface(),dt=1/30;
  let frames=0,turns=0,tab=0,cups=0;
  function emit(name,gain,point,channel,rate){
    assert.ok(bank.index[name],name+' missing sample');
    assert.ok(gain>0&&gain<=.2&&rate>.57&&rate<1.16);
    assert.ok(!life.private&&!life.away&&!life.hidden,'sound behind private door');
    const type=name.replace(/\d+$/,'');
    counts[type]=(counts[type]||0)+1;
  }
  function cosAngle(a,b){
    let trace=0;
    for(const k of [0,1,2,4,5,6,8,9,10])trace+=a[k]*b[k];
    return (trace-1)*.5;
  }
  function relative(f,h){
    return times([f[0],f[4],f[8],0,f[1],f[5],f[9],0,f[2],f[6],f[10],0,0,0,0,1],h);
  }
  time.set(20830*1440+845);
  time.setWeather('sun');
  for(const [id,scene] of Object.entries(Apt.activities)){
    controller.preview(id,true);
    const previous={};
    const hold=scene.pose==='read'?15.74:scene.pose==='soda'?8.47:
      ['sway','reach','shoulder','meal'].includes(scene.pose)?10:6.9;
    for(let i=0;i<60*30;i++){
      const travel=controller.advance(dt);
      if(life.scene.id!==id)break;
      hero.walkPhase=travel>.0001?((hero.walkPhase||0)+travel*30/Apt.stride.length)%30:null;
      const {frame,actor}=poseFrame(dt,Math.floor(life.seconds*24)%240);
      const bone=n=>frame.subarray(16*slot(n),16*slot(n)+16);
      const at=n=>transform(bone(n),bind.get(16*slot(n)));
      const note=id+' '+life.phase+' '+life.age.toFixed(2);
      for(const s of ['.L','.R']){
        const fore=bone('Forearm'+s),hand=bone('Hand'+s),wrist=at('Hand'+s);
        const bend=dot(unit(sub(wrist,at('Forearm'+s))),unit(sub(at('Middle1'+s),wrist)));
        const reading=scene.pose==='read'&&life.phase==='stay'&&life.age>10;
        assert.ok(bend>(reading?.8:.53),note+' folded palm '+s);
        assert.ok(cosAngle(fore,hand)>.35,note+' rolled cuff '+s);
        const local=relative(fore,hand);
        if(previous[s]){
          assert.ok(cosAngle(local,previous[s].local)>.95,note+' wrist snapped '+s);
          assert.ok(cosAngle(hand,previous[s].hand)>.9,note+' sudden hand turn '+s);
        }
        previous[s]={local,hand};
      }
      if(life.phase==='stay'&&scene.pose==='read'&&life.age>12.68&&life.age<13.36){
        const {model:m,curl}=life.props.find(p=>p.id==='page');
        const skin=tip(frame,actor,'Index3.L');
        // Compare actual skin vertices to the same arc as the rendered sheet.
        let d=1;
        for(let u=0;u<=80;u++){
          const p=transform(m,Apt.leafEdge(curl,u/80));
          for(const v of skin){
            const h=dot(sub(v,p),[m[4],m[5],m[6]]);
            if(Math.abs(h)>.106)continue;
            const v0=v[0]-p[0]-h*m[4],v1=v[1]-p[1]-h*m[5],v2=v[2]-p[2]-h*m[6];
            d=Math.min(d,v0*v0+v1*v1+v2*v2);
          }
        }
        assert.ok(Math.sqrt(d)<.004,note+' index missed the leaf');
        turns++;
      }
      if(life.phase==='stay'&&id==='soda'&&life.age>1.09&&life.age<1.62){
        const ring=Apt.sodaOpening(life).ring,can=life.props.find(p=>p.id==='can').model;
        const edge=transform(can,[-.003,.069+.0195*Math.sin(ring),-.0195*Math.cos(ring)]);
        const points=tip(frame,actor,'Index3.R');
        assert.ok(points.some(p=>Math.hypot(...sub(p,edge))<.0045),note+' pull tab missed');
        tab++;
      }
      if(id==='dine'&&life.phase==='stay'&&life.age>6.64&&life.age<10.23){
        const {at:[x,y,z]}=Apt.mealCup(life);
        for(const digit of ['Thumb','Index','Middle','Ring','Little']){
          let nearest=Infinity;
          for(const [u,v,w] of tip(frame,actor,digit+'3.L')){
            assert.ok(v>.772,'left fingertips below tabletop');
            const radius=.037+.006*Apt.clamp((v-y+.069)/.136);
            const gap=Math.max(Math.hypot(u-x,w-z)-radius,Math.abs(v-y)-.069);
            nearest=Math.min(nearest,gap);
          }
          assert.ok(nearest>-.002,note+' '+digit+' through cup');
          if(y>.843)assert.ok(nearest<.003,note+' '+digit+' lost cup');
        }
        if(y>.843)cups++;
      }
      cue(dt,hero,time.weather,emit);
      frames++;
      if(life.phase==='stay'&&life.age>=hold&&life.preview)controller.resume();
      if(scene.pose==='walk'&&i>=600)break;
    }
  }
  assert.ok(turns>=54&&tab>=14&&cups>=15);
  assert.equal(counts.cup,2,'one cup on the dining table and one at the coffee machine');
  assert.equal(counts.page,3);
  assert.equal(counts.open,1);assert.equal(counts.fizz,1);
  for(const n of ['step','pad','mouse','key','seal','shut','cushion','blanket','dish'])assert.ok(counts[n],n);
  // Replaying a close-up primes a new contact. Merely seeking past an
  // action, pausing the sky or drawing twice cannot replay the sound.
  for(const [key,name] of [['yawn','yawn'],['film','smile'],['settle','sigh'],['pages','page']]){
    const before=counts[name]||0;
    controller.inspect(key);
    for(let i=0;i<157;i++){
      controller.advance(dt);poseFrame();
      cue(dt,hero,time.weather,emit);
    }
    assert.equal(counts[name],before+1,name);
    controller.jump('sofaBook');life.age=14;poseFrame();
    cue(dt,hero,time.weather,emit);
    assert.equal(counts[name],before+1,name+' after seek');
  }
  time.setWeather('auto');
  console.log(frames+' two-wrist samples, '+turns+' page contacts, cup, pull tab, hand-offs and sound cues passed.');
}
function quietRooms(){
  const options=Apt.soundPreferences();
  assert.equal(options.volume,24);
  assert.ok(options.ambience&&options.actions&&!options.voice);
  assert.equal(Apt.soundPreferences({volume:-25}).volume,0);
  assert.equal(Apt.soundPreferences({volume:1000}).volume,100);
  const listener=i=>Apt.fixedView(Apt.dailyViews[i],16/9);
  const life={doors:room.doors.map(()=>0),phase:'stay',scene:{pose:'pc',id:'deskPC'},
    seconds:0,age:0,cutId:0,fridge:0,entry:0,weight:1};
  const path=i=>Apt.soundPath(listener(i),Apt.playMouse,room,life);
  const desk=path(3),shut=path(0),bed=path(5);
  life.doors[1]=1;
  const open=path(0);
  assert.ok(desk.gain>open.gain&&open.gain>2*shut.gain&&shut.gain>bed.gain);
  assert.ok(desk.hz>open.hz&&open.hz>shut.hz&&shut.hz>bed.hz);
  // Test unobstructed sources on the two sides of the table. From
  // the studio both would be heard through the same doorway.
  const cam=listener(0);
  for(const side of [-1,1]){
    const src=Apt.add(cam.eye,Apt.mul([cam.view[0],0,cam.view[8]],side*1.5));
    assert.ok(side*Apt.soundPath(cam,src,room,life).pan>.1);
  }
  // A continuous game should leave room for long quiet gaps, even when
  // it's pouring. Hiding the actor suppresses all personal sounds.
  const hero={life,x:-1.25,z:-1.88,walkPhase:null},emit=Apt.homeCues(Apt.seed(189));
  const keys=[],thunder=[];
  for(let i=0;i<18000;i++){
    life.age=life.seconds=(i+1)/30;
    life.hidden=i>=15300;
    life.controls=Apt.deviceInput('pc',life.age,1,{active:false});
    emit(1/30,hero,{rain:i<3000?.56:.96},(name,v,point,group)=>{
      if(name==='rumble'){assert.equal(group,'ambience');thunder.push(life.age)}
      else{
        assert.ok(!life.hidden&&group==='actions'&&v<.12);
        keys.push(life.age);
      }
    });
  }
  const gaps=keys.slice(1).map((t,i)=>t-keys[i]);
  assert.ok(keys.length>30&&keys.length<195);
  assert.ok(Math.min(...gaps)>.53&&Math.max(...gaps)>7);
  assert.ok(thunder.length>=1&&thunder.length<=2&&thunder[0]>245);
  if(thunder.length>1)assert.ok(thunder[1]-thunder[0]>229);
  console.log('Sound preferences, distance, left/right, sliding doors, hidden actor, quiet gaps and remote thunder passed.');
}

function deviceContacts(){
  const {add,sub,mul,transform,unit,dot}=Apt;
  const controller=Apt.household(room,walk,time,1342),{life}=controller;
  const surface=fingerSurface();
  const digits=['Index','Middle','Ring','Little','Thumb'];
  let count=0,jumps=0;
  for(const [key,scene] of Object.entries(Apt.activities)){
    const pc=scene.pose==='pc';
    if(!pc&&!['phone','pad','console'].includes(scene.prop))continue;
    controller.jump(key);
    const cycle=pc||['sofaPhone','sofaNS','sofaPad'].includes(key);
    const pressed=new Set();
    let previous=hero.game.height,scroll=0;
    for(let i=0;i<(cycle?246:30);i++){
      controller.advance(1/30);
      const {actor,frame}=poseFrame(),input=life.controls;
      const device=life.props[0]?.model;
      function position(label){
        const j=slot(label)*16;
        return transform(actor,transform(frame.subarray(j),bind.get(j)));
      }
      const tip=label=>surface(frame,actor,label);
      for(const side of ['.L','.R']){
        const hand=position('Hand'+side);
        const forearm=sub(hand,position('Forearm'+side)),palm=sub(position('Middle1'+side),hand);
        assert.ok(dot(unit(forearm),unit(palm))>.74,key+' wrist angle '+side);
        if(pc){
          const keys=side==='.L',actions=keys?input.press.slice(0,5):input.clicks;
          actions.forEach((push,f)=>{
            const y=keys?.813-.0032*push:input.mouse[1]+.022-.0024*push;
            const gap=Math.min(...tip(digits[f]+'3'+side).map(p=>p[1]))-y;
            assert.ok(gap>-.00085&&gap<.005,key+' keycap clearance '+gap);
            if(push>.98){
              assert.ok(gap<.001,key+' missed press '+gap);
              pressed.add(side+f);
            }
          });
        }else{
          const goal=input.thumbs[side==='.L'?0:1];
          const p=transform(device,goal),n=transform(device,[0,0,-1],0);
          const surface=tip('Thumb3'+side).map(v=>sub(v,p));
          const gap=Math.min(...surface.map(v=>dot(v,n)));
          assert.ok(gap>-.0008&&gap<.0008,key+' thumb depth '+gap);
          assert.ok(surface.some(v=>Math.hypot(...v)<.0026),key+' missed thumb target');
          if(input.kind==='phone'&&input.scroll>scroll){
            assert.ok(goal[2]>=-.0085||side==='.R',key+' scrolled without touching');
          }
        }
      }
      if(hero.game.height&&!previous){
        assert.ok((pc?input.press[4]:input.presses[2])>.92,key+' jump without press');
        jumps++;
      }
      scroll=input.scroll||0;previous=hero.game.height;count++;
    }
    if(pc)assert.equal(pressed.size,7,'both clicks and all five keys should move');
  }
  assert.ok(jumps>4);
  controller.jump('work');
  const handKeys=new Set();
  let taps=0,miss=0;
  for(let i=0;i<1270;i++){
    // The keyboard coordinates come from the rendered keycaps, and
    // the finger pads from the skinned hand mesh in world coordinates.
    life.age=life.seconds=i/30;
    const {frame,actor}=poseFrame(),input=life.controls,keys=[];
    Apt.drawLaptop(hero,(id,m)=>{if(id.startsWith('notebookKey'))keys.push(m)},v=>{
      const m=Apt.rotation(0,v[0],v[2]);m[13]=v[1];return m;
    });
    assert.equal(keys.length,9);
    assert.ok(input.laptop&&!input.clicks.some(Boolean));
    for(let k=0;k<keys.length;k++){
      const digit=digits[k<5?k:k-5]+'3'+(k<5?'.L':'.R');
      const low=surface(frame,actor,digit).reduce((a,b)=>a[1]<b[1]?a:b);
      const cap=keys[k],delta=low[1]-cap[13]-.0021;
      assert.ok(delta>-.00085&&delta<.005,'hover height '+delta);
      if(input.press[k]>.97){
        miss=Math.max(miss,Math.abs(delta));
        assert.ok(Math.hypot(low[0]-cap[12],low[2]-cap[14])<.009,'missed laptop key '+k);
        handKeys.add(k);taps++;
      }
    }
  }
  assert.ok(miss<.0007);assert.equal(handKeys.size,9);
  console.log(taps+' laptop presses. Largest vertical error '+(miss*1e3).toFixed(2)+' mm.');
  console.log(count+' device poses passed for thumbs, keycaps, clicks and '+jumps+' synchronized jumps.');
}
function moments(){
  const {sub,transform,unit,dot}=Apt;
  const dist=(a,b)=>Math.hypot(...sub(a,b));
  const controller=Apt.household(room,walk,time,1066),{life}=controller;
  time.set(20830*1440+842);time.paused=true;
  const start=time.time;
  // Seek backwards as well as forwards. A reflection, a new camera, or a
  // lower frame rate may sample a subset of these times in any order.
  const natural=new Set();
  for(const scene of Object.values(Apt.activities))for(const hour of [10,23]){
    const plan=Apt.planMoments(scene,71707+hour,hour*60);
    let prev=0;
    for(let i=0;i<=3200;i++){
      const age=i/4,hit=plan.read(age);
      if(hit.name)natural.add(hit.name);
      assert.ok(hit.clock>=prev-1e-6&&hit.clock-prev<=.25001,scene.id+' time discontinuity');
      prev=hit.clock;
      if(scene.pose==='read'&&hit.name)assert.ok(hit.clock%16.2<8,'page stopped in mid turn');
    }
    const fresh=Apt.planMoments(scene,71707+hour,hour*60);
    for(const t of [0,19,25,57,187,330,629])assert.deepEqual(plan.read(t),fresh.read(t));
  }
  for(const cut of Object.values(Apt.closeUps))if(cut.beat)assert.ok(natural.has(cut.beat),cut.beat);
  for(const id of ['message','distance']){
    const cut=Apt.closeUps[id],plan=Apt.planMoments(Apt.activities[cut.scene],1066,820,cut);
    nearly(plan.read(cut.age+2).clock,plan.read(cut.age+4.5).clock);
  }
  const lids=new Float32Array(4),extra=new Float32Array(3);
  const corner=(frame,i)=>frame.subarray(slot(i)*16,slot(i)*16+16);
  function angle(a,b){
    let trace=0;
    for(const i of [0,1,2,4,5,6,8,9,10])trace+=a[i]*b[i];
    return Math.acos(Apt.clamp((trace-1)/2,-1,1));
  }
  let poses=0,contacts=0;
  for(const key of [...Object.keys(Apt.closeUps),'seatedHair']){
    const seated=key==='seatedHair';
    const cut=Apt.closeUps[seated?'hair':key];
    if(seated){
      // The arm starts on the skirt here. While standing it starts at
      // the side, which gives a different wrist roll on the way up.
      controller.jump('sofaFilm');
      life.plan=Apt.planMoments(life.scene,1034,852,cut);life.age=cut.age;
    }else{
      controller.inspect(key);
      assert.equal(life.closeUp,key);assert.equal(life.scene.id,cut.scene);
    }
    life.seconds=seated?5.5:0;
    const views=seated?[]:[16/9,9/19].map(r=>Apt.fixedView(Apt.closeUpView(key,hero),r).vp);
    let previous,heel,seen=false,won=false,focus=false,look=false,smile=false;
    const fps=30;
    for(let i=0;i<fps*9;i++){
      time.advance(1/fps);controller.advance(1/fps);
      const {frame,actor}=poseFrame(1/fps,Math.floor(life.seconds*24)%clips.tide.frames);
      const bone=n=>corner(frame,n),at=n=>transform(bone(n),bind.get(slot(n)*16));
      const face=bone('Head'),m=life.moment;
      ++poses;
      if(i%30===0)assert.deepEqual(Apt.sampleMoments(hero),m);
      for(const vp of views){
        const p=cut.focus||transform(actor,at('Head')),q=transform(vp,p);
        const depth=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];
        assert.ok(depth>0&&Math.abs(q[0])<depth&&Math.abs(q[1])<depth,key+' camera');
      }
      Apt.faceWeights(m,life,lids,extra);
      for(const v of [...lids,...extra])assert.ok(v>=0&&v<=1,key+' expression');
      assert.ok(lids[0]+lids[1]<=1.00001&&lids[3]+extra[2]<=1.00001);
      seen||=m.name===cut.beat;
      smile||=lids[2]>.59;
      if(m.focus>.91)focus=true;
      if(m.won>.65){assert.ok(hero.game.score>0&&focus);won=true}
      if(key==='distance'&&m.away>.96&&face[8]>.62)look=true;
      if(key==='wake')assert.equal(life.blackout,0);
      if(key==='shift'){
        heel??=at('Foot.R');
        assert.ok(dist(heel,at('Foot.R'))<.0004,'seated ankle slid');
        if(m.scoot>.73)assert.ok(at('Hips')[0]>.022);
      }
      if(m.touch){
        const {name,hand,hold,u}=m.touch;
        const side=name==='hair'?'.L':'.R';
        assert.ok(hand>=0&&hand<=1);
        if(previous)for(const joint of ['Hand','Forearm','UpperArm','Index2','Thumb3']){
          const step=angle(corner(previous,joint+side),bone(joint+side));
          assert.ok(step<.35,key+' '+joint+' sudden turn '+step);
        }
        const wrist=at('Hand'+side);
        assert.ok(dot(unit(sub(wrist,at('Forearm'+side))),unit(sub(at('Middle1'+side),wrist)))>.61,key+' folded wrist');
        if(hold>.99&&hand>.9999){
          ++contacts;
          if(name==='rub'){
            const p=transform(face,[-.046,1.412,.074]);
            assert.ok(dist(at('Index2.R'),p)<.0053,key+' missed eye');
            assert.ok(lids[0]+lids[1]>.94);
          }else if(name==='yawn'){
            assert.ok(dist(at('Middle1.R'),transform(face,[-.018,1.345,.132]))<.001,'palm drift');
          }else{
            const b=Apt.clamp((u-1.41)/1.18),t=b*b*(3-2*b);
            const p=[.090+.012*Math.sin(Math.PI*t)+.036*t,1.422+.013*Math.sin(Math.PI*t)-.011*t,.083-.080*t];
            assert.ok(dist(at('Index3.L'),transform(face,p))<.001,'hair contact');
          }
        }
      }
      previous=frame;
    }
    assert.ok(seen||!cut.beat,key+' trigger');
    if(key==='message'||key==='film')assert.ok(smile,key+' smile');
    if(key==='distance')assert.ok(look);
    if(key==='play')assert.ok(won);
    assert.equal(time.time,start);
    controller.resume();assert.equal(life.closeUp,'');
  }
  assert.ok(contacts>120);
  // A pending appointment must let the fingers clear the face before
  // standing up. A normal wake opens the curtains and releases the bed.
  for(const key of ['tired','hair','pages','distance']){
    controller.inspect(key);
    for(let i=0;i<90;i++)controller.advance(1/30);
    controller.resume();controller.advance(1/30);
    assert.equal(life.phase,'stay',key+' was interrupted');
    for(let i=0;i<240&&life.phase==='stay';i++)controller.advance(1/30);
    assert.equal(life.phase,'finish',key+' blocked the schedule');
  }
  controller.jump('sleep');controller.resume();
  let awake=false,cleared=false;
  for(let i=0;i<570;i++){
    controller.advance(1/30);
    if(life.scene.id!=='sleep'){cleared=true;break}
    poseFrame();
    if(hero.seat?.rest>.99){
      Apt.faceWeights(life.moment,life,lids,extra);nearly(lids[0],1);nearly(lids[1],0);
    }
    if(life.phase==='wake'&&life.moment.touch?.hold>.9){
      awake=true;assert.equal(life.blackout,0);assert.equal(hero.action,'seated');
    }
  }
  assert.ok(awake&&cleared);time.paused=false;
  console.log(poses+' companion frames, '+contacts+' head contacts, both camera aspects, paused cues and wake-up passed.');
}
// The new props have small working surfaces. Check against the skinned
// fingers, not just the pivots at the wrist or the last phalanx.
function dailyDetails(){
  const {transform,dot,unit,sub,clamp}=Apt;
  time.set(20830*1440+853);
  const controller=Apt.household(room,walk,time,1066),{life}=controller;
  const tip=fingerSurface();
  const bone=(f,n)=>f.subarray(slot(n)*16,slot(n)*16+16);
  const local=(m,p)=>[0,4,8].map(i=>dot(sub(p,m.slice(12,15)),m.slice(i,i+3)));
  function sample(age){
    life.age=life.seconds=age;controller.advance(0);
    return poseFrame();
  }
  const served=new Set(),menu=Object.keys(Apt.dishes);
  for(let day=20817;day<20820;day++){
    const meals=Apt.routine(day,1066).filter(v=>v.id==='dine');
    assert.equal(meals.length,3);
    meals.forEach((event,course)=>{
      const dish=Apt.dishFor(event,1066);
      assert.equal(Math.floor(menu.indexOf(dish)/3),course);
      served.add(dish);
    });
  }
  assert.equal(served.size,menu.length);
  for(const dish of menu){
    controller.inspect('service',dish);assert.equal(life.dish,dish);
    let dip=1;
    for(let i=42;i<=106;i++){
      sample(i/30);
      const spoon=life.props.find(v=>v.id==='spoon').model;
      dip=Math.min(dip,transform(spoon,[0,0,.085])[1]-Apt.plate[1]);
    }
    nearly(dip,Apt.dishes[dish].scoop*.001,.0026);
    assert.ok(life.props.some(v=>v.id==='bite'),dish+' spoonful');
    const marks=new Set();
    let last=[0,0,0,0];
    for(const step of [1,2,3,9,12,23,51,108]){
      sample(step*Apt.bitePeriod+2.09);
      const portion=Apt.mealPortion(life),{x,z}=portion;
      const spoon=life.props.find(v=>v.id==='spoon').model;
      const p=transform(Apt.rotation(Math.atan2(.77,.635)),[x,0,z]);
      const at=sub(transform(spoon,[0,0,.085]),Apt.plate);
      assert.ok(Math.hypot(p[0]-at[0],p[2]-at[2])<.006,dish+' missed the new scoop point');
      nearly(at[1],Apt.dishes[dish].scoop*.001-portion.dip,.0026);
      assert.ok(portion.marks.every((m,i)=>m>=last[i]&&m<=.015),dish+' food level');
      marks.add([x,z].join(','));last=portion.marks;
    }
    assert.equal(marks.size,3);
    assert.ok(Math.max(...last)>.008);
    life.mealAge=life.age;life.phase='rise';
    assert.deepEqual(Apt.mealPortion(life).marks,last,'food reappeared while standing');

  }
  Apt.mealParts((name,build)=>{
    const b=new Apt.Batch();build(b);
    assert.ok(b.data.every(Number.isFinite)&&b.indices.length>0,name+' mesh');
  });
  controller.inspect('brew');
  {
    const {actor,frame}=sample(1.67);
    const press=tip(frame,actor,'Index3.R');
    assert.ok(press.some(p=>Math.hypot(...sub(p,Apt.brewKey))<.0024));
    let level=0;
    for(let i=0;i<220;i++){
      controller.advance(1/30);
      if(life.phase!=='brew')break;
      poseFrame();
      const cup=life.props.find(p=>p.id==='mocha').model;
      const hot=Apt.hotCup(life);
      nearly(cup[5],1);
      if(hot.riseCup<.0001)nearly(Math.hypot(...sub(cup.slice(12,15),Apt.coffeePoint)),0,.0005);
      if(hot.flow>.6)assert.ok(!hot.riseCup,'mug moved before end of pour');
      assert.ok(hot.fill>=level&&hot.fill<=1);level=hot.fill;
    }
    nearly(level,1);
  }
  for(const key of ['coffee','tea']){
    controller.inspect(key);
    for(const t of [2,3.8,4.84,5.61,7.27,5.6+(key==='coffee'?21.3:24.6)*6]){
      const {actor,frame}=sample(t);
      const cup=life.props.find(v=>v.id==='porcelain'||v.id==='mocha').model;
      const hot=Apt.hotCup(life);
      if(hot.drink>.9){
        const lip=transform(actor,transform(bone(frame,'Head'),[0,1.357,.098]));
        const [x,y,z]=local(cup,lip);
        assert.ok(Math.abs(y-.056)<.009&&Math.abs(Math.hypot(x,z)-.043)<.006,key+' missed the rim');
      }
      for(const side of ['.L','.R'])for(const finger of ['Index','Middle','Ring','Little','Thumb']){
        const gap=Math.min(...tip(frame,actor,finger+'3'+side).map(v=>{
          const [x,y,z]=local(cup,v),radius=.037+.006*clamp((y+.057)/.113);
          return Math.max(Math.hypot(x,z)-radius,Math.abs(y)-.057);
        }));
        assert.ok(Math.abs(gap)<.0009,key+' grip '+finger+side+' '+gap);
      }
    }
  }
  for(const key of ['chips','cookie']){
    const chip=key==='chips';
    controller.inspect(key);
    for(const t of [3.16,4.55,5.87,6.4,7.86]){
      const {frame,actor}=sample(t),piece=life.props[1];
      assert.ok(piece.id.endsWith(t<5.98?'Whole':'Nibble'));
      for(const digit of ['Index3.R','Thumb3.R']){
        const gap=Math.min(...tip(frame,actor,digit).map(v=>{
          const [x,y,z]=local(piece.model,v);
          return Math.abs(z-(chip?8*x*x-10*y*y:0))-(chip?.002:.005);
        }));
        assert.ok(Math.abs(gap)<.0006,key+' pinch '+digit+' '+gap);
      }
    }
    sample(9);assert.equal(life.props.length,1,'a second bite finishes the piece');
  }
  controller.inspect('notes');
  const keys=new Set();
  for(let i=0;i<36*30;i++){
    const {actor,frame}=sample(i/30),input=life.controls;
    assert.ok(!hero.game.active);
    if(!input)continue;
    if(input.think>.7)assert.ok(!input.press.some(Boolean));
    input.press.forEach((amount,key)=>{
      if(amount<.986)return;
      const digit=['Index','Middle','Ring','Little','Thumb'][key%5]+'3.'+(key<5?'L':'R');
      const {x,z}=Apt.playKeys[key];
      const hit=tip(frame,actor,digit).some(([a,b,c])=>Math.abs(a+2.078-z)<.0099&&
        Math.abs(b-.813+.0032*amount)<.0009&&Math.abs(c+1.845+x)<(key===4?.038:.01));
      assert.ok(hit,'missed key '+key+' '+digit);keys.add(key);
    });
  }
  assert.equal(keys.size,9);
  controller.inspect('chat');
  for(const t of [7,12.61,16.87,22,27.57,32.2]){
    sample(t);
    const input=life.controls,dialogue=Apt.deskDialogue(input);
    assert.ok(!hero.game.active&&input.study&&input.topic>=0);
    assert.equal(dialogue.rows.length,Math.floor(input.count/34));
    if(input.count%34)assert.ok(dialogue.draft);
    else assert.equal(dialogue.draft,'');
    if(t===16.87||t===32.2)assert.ok(dialogue.rows.at(-1)[1].length>10);
    if(t===12.61||t===27.57)assert.equal(dialogue.rows.at(-1)[1],'');
  }
  const talks=new Set();
  for(let i=0;i<8;i++){
    const {title,rows}=Apt.deskDialogue(Apt.study(36*i+34,1,false,true));
    talks.add(title);
    assert.ok(rows.length===2&&rows.flat().every(s=>s.length>0&&s.length<31));
  }
  assert.equal(talks.size,8);
  controller.inspect('headset');
  for(const t of [1.28,2.24,2.95,3.38,3.53,3.6,6.65,11.26,11.75,13.21,28.51]){
    const {actor,frame}=sample(t),m=life.props[0].model;
    if(t>3.21){
      const mid=transform(actor,transform(bone(frame,'Head'),Apt.earCenter));
      nearly(Math.hypot(...sub(m.slice(12,15),mid)),0,.0003);
    }
    const {hold,adjust,rim}=Apt.headsetAt(life);
    // Compare the actual rendered bridge and cups to the two grip planes.
    const parts={};
    Apt.showHeadset(m,life,(id,q)=>{parts[id]=q});
    for(const [name,s] of [['cupLeft',1],['cupRight',-1]]){
      const plane=local(m,parts[name].slice(12,15));
      nearly(plane[0],s*rim,.00001);
      const end=transform(parts.headband,[s*.128,.066,0]);
      const slider=transform(parts[name],[-s*.015,.066,0]);
      assert.ok(Math.hypot(...sub(end,slider))<.0001,'broken headband');
    }
    for(const s of ['.L','.R'])for(const d of ['Index','Middle','Ring','Little','Thumb']){
      const gap=Math.min(...tip(frame,actor,d+'3'+s).map(v=>{
        const [x,y,z]=local(m,v),r=Math.hypot(y,z);
        const d=Math.abs(x)-rim;
        return Math.min(Math.max(d+.007,r-.0439),Math.max(d+.003,r-.041),
          Math.max(d+.0016,r-.0397),Math.max(d,r-.0387));
      }));
      const touch=hold>.999||s==='.L'&&adjust>.999;
      assert.ok(gap>-.0006&&(!touch||gap<.0006),'earpiece '+t+' '+d+s);
    }
  }
  controller.inspect('cuddle','lantern');
  sample(4.53);
  assert.ok(life.hugging&&life.embrace.every(Number.isFinite));
  assert.equal(life.programme,'lantern');
  const tv={};
  Apt.startTV(tv,{at:20830*1440+1112},1066);
  const channels=new Set();
  for(let i=0;i<Object.keys(Apt.programmes).length;i++){
    channels.add(tv.programme);Apt.airTV(tv,Apt.programmes[tv.programme].length);
  }
  assert.equal(channels.size,Object.keys(Apt.programmes).length);
  const duration=Array.from(channels,id=>Apt.programmes[id].length).reduce((a,b)=>a+b,0);
  const [first,second,third]=channels;
  assert.equal(tv.programme,first);nearly(tv.airTime,0);
  Apt.airTV(tv,3*duration+Apt.programmes[first].length+Apt.programmes[second].length+1.25);
  assert.equal(tv.programme,third);nearly(tv.airTime,1.25);
  for(const programme of channels){
    controller.inspect('tvShow',programme);
    assert.equal(life.programme,programme);
    const length=Apt.programmes[programme].length;
    for(let i=0;i<length*20;i++){
      life.airTime=i/20;
      assert.ok(Apt.tvFocus(life,.14,-1).every(Number.isFinite));
    }
    Apt.airTV(life,.1);
    assert.equal(life.programme,programme);nearly(life.airTime,.05);
    controller.inspect('tvShow',programme);assert.equal(life.airTime,0);
    Apt.airTV(life,5*length+1.75);
    assert.equal(life.programme,programme);nearly(life.airTime,1.75);
  }
  controller.resume();
  console.log(served.size+' dishes, '+channels.size+' TV programmes, tea, coffee, snacks, headphones, cushion and '+keys.size+' study keys passed.');
}

function softGoodsAndPantry(){
  time.set(20791*1440+205);
  const {transform,sub}=Apt;
  const gap=(p,q)=>Math.hypot(...sub(p,q));
  const controller=Apt.household(room,walk,time,1066),{life}=controller;
  controller.inspect('cuddle','lantern');
  const cover=new Apt.Batch();
  Apt.softThings((id,build)=>{if(id==='pillow')build(cover)});
  let vertices,compression=0,previous;
  // Inspect the same vertex stream sent to WebGL, including the seam.
  const render=Apt.pillowMesh(cover,new Proxy({
    bufferSubData(_,offset,data){vertices=data}
  },{get:(gl,k)=>gl[k]||(()=>{})}));
  for(let i=0;i<=159;i++){
    const age=i/30;
    life.age=age;life.seconds=age;controller.advance(0);
    const {frame,actor}=poseFrame();
    const joint=n=>transform(actor,transform(frame.subarray(slot(n)*16),bind.get(slot(n)*16)));
    const pillow=life.props.find(p=>p.id==='pillow')?.model||Apt.pillowIdle();
    if(age<1.3)pillow.forEach((x,k)=>nearly(x,Apt.pillowIdle()[k]));
    const step=[pillow.slice(12,15),joint('Hand.R'),joint('Hand.L')];
    if(previous)for(let j=0;j<3;j++)assert.ok(gap(step[j],previous[j])<.038,'abrupt cushion reach '+age);
    previous=step;
    if(age>1.23&&age<1.68){
      const a=life.embrace;
      assert.ok(a[7]>.147&&a[13]<.114&&a[14]>.006&&a[30]>.4,'hook the top before drawing it over');
    }
    if(age>2.49&&age<3.28){
      // Either palm has a fingertip hooked over its respective side.
      const a=life.embrace;
      assert.ok(a[12]<-.05&&a[36]>.05&&a[14]<.1&&a[38]<.1);
    }
    if(age>4.79){
      assert.ok(step[1][1]>step[2][1]+.063,'stagger upper and supporting arms');
      for(const s of ['.L','.R'])assert.ok(joint('Forearm'+s)[1]+.041<joint('UpperArm'+s)[1],'elbow held aloft');
    }
    if(i&&i%9===0){
      render(life.embrace);assert.ok(vertices.every(Number.isFinite));
      for(let j=0;j<vertices.length;j+=10)compression=Math.max(compression,Math.abs(vertices[j]-cover.data[j]));
    }
  }
  assert.ok(compression>.008&&compression<.066);
  // Finish from a hold, including the release and the last withdrawal.
  controller.resume();
  let returning=false,parked=false;
  for(let i=0;i<660;i++){
    controller.advance(1/30);
    const {frame,actor}=poseFrame();
    if(life.phase==='finish')returning=true;
    if(!returning)continue;
    const pillow=life.props.find(p=>p.id==='pillow')?.model||Apt.pillowIdle();
    const hand=n=>transform(actor,transform(frame.subarray(slot(n)*16),bind.get(slot(n)*16)));
    const step=[pillow.slice(12,15),hand('Hand.R'),hand('Hand.L')];
    for(let j=0;j<3;j++)assert.ok(gap(step[j],previous[j])<.039,'abrupt cushion release '+life.age);
    previous=step;
    if(life.phase!=='finish'){
      assert.ok(!life.hugging);
      pillow.forEach((x,k)=>nearly(x,Apt.pillowIdle()[k]));
      parked=true;break;
    }
  }
  assert.ok(parked,'cushion was never returned to the sofa');
  render(null);
  assert.ok(vertices.every((v,i)=>v===Math.fround(cover.data[i])));
  // The cover can be thinner than a finger where the palm meets
  // the lower seam. Inspect both the leather and the metal ring all
  // the way through a long hold, including each little readjustment.
  const satchel=slot('Satchel'),pack=[],slide=Apt.satchelRig(order,slot);
  for(const node of model.meshes)for(const part of node.primitives){
    const a=part.attributes;
    if(a.JOINTS_0==null)continue;
    const pos=attribute(a.POSITION),js=attribute(a.JOINTS_0),ws=attribute(a.WEIGHTS_0);
    for(let j=0;j<js.length;j+=4){
      if(js[j]!==satchel||ws[j]<.999)continue;
      pack.push(...pos.subarray(j*.75,j*.75+3));
    }
  }
  assert.ok(pack.length>6000);
  controller.inspect('cuddle','lantern');
  let gapMin=1;
  for(let i=0;i<=246;i++){
    const age=i<48?2.27+i/14:5.72+(i-48)*.519;
    life.age=life.seconds=age;controller.advance(0);
    const {frame,actor}=poseFrame();
    slide(frame,life,hero.seat);
    const bag=Apt.times(actor,frame.subarray(satchel*16)),p=life.props.find(p=>p.id==='pillow').model;
    const scale=Math.hypot(p[8],p[9],p[10]);
    // Project into the cushion frame in metres, ignoring its thickness scale.
    const inv=new Float32Array([p[0],p[4],p[8]/scale,0,p[1],p[5],p[9]/scale,0,p[2],p[6],p[10]/scale,0,0,0,0,1]);
    for(let k=0;k<3;k++)bag[12+k]-=p[12+k];
    const m=Apt.times(inv,bag);
    for(let j=0;j<pack.length;j+=3){
      const x=pack[j],y=pack[j+1],z=pack[j+2];
      if(Math.abs(x*m[0]+y*m[4]+z*m[8]+m[12])>.16||
         Math.abs(x*m[1]+y*m[5]+z*m[9]+m[13])>.147)continue;
      const front=x*m[2]+y*m[6]+z*m[10]+m[14];
      gapMin=Math.min(gapMin,.006-front);
    }
  }
  assert.ok(gapMin>.001,'pouch breaks through the cushion '+gapMin);
  const [cx,cy,cz]=Apt.coldCan;
  for(const build of [Apt.pantry,Apt.doorBins]){
    const b=new Apt.Batch();
    build(b);assert.ok(b.data.every(Number.isFinite));
    for(let j=0;j<b.data.length;j+=10){
      const x=b.data[j],y=b.data[j+1],z=b.data[j+2];
      if(build===Apt.doorBins){
        assert.ok(Math.hypot(x,z)<.43&&z<.14,'door rack catches liner');
        assert.ok(y<1.095||y>1.34,'rack obstructs the extended drinks shelf');
      }else{
        if(Math.abs(y-cy)<.064)
          assert.ok(Math.hypot(x-cx,z-cz)>.045,'duplicate can or obstructed pickup');
        if(z<4.13&&x>4.47&&x<4.862)assert.ok(y>1.094&&y<1.34,'bin hits shelf');
      }
    }
  }
  // Meal previews and the unmodified daily agenda use the same kitchen
  // inventory. A large time jump must not move stock in an open fridge.
  const at=20791*1440+1439;
  time.set(at);
  controller.inspect('pantry');
  const first=Apt.nextDish(at,1066);
  assert.equal(life.pantryDish,first);
  assert.ok(life.fridge>.98);
  time.set(at+735);
  controller.advance(1/30);
  assert.equal(life.pantryDish,first,'midnight jump rearranged visible food');
  assert.ok(life.fridge>.98);
  controller.inspect('pantry');
  assert.notEqual(life.pantryDish,first);
  assert.equal(life.pantryDish,Apt.nextDish(time.time,1066));
  const groceries=new Apt.Batch(),groups=Apt.pantry(groceries);
  const covered=new Set();
  for(let d=20781;d<20790;d++){
    const agenda=Apt.routine(d,1066);
    for(const meal of agenda.filter(e=>e.id==='dine')){
      const dish=Apt.dishFor(meal,1066);
      covered.add(dish);
      assert.equal(Apt.nextDish(meal.at-12,1066),dish);
      controller.inspect('pantry',dish);
      assert.equal(life.pantryDish,dish);
    }
    const breakfast=Apt.routine(d+1,1066).find(e=>e.id==='dine');
    assert.equal(Apt.nextDish(d*1440+1438,1066),Apt.dishFor(breakfast,1066));
  }
  assert.equal(covered.size,9);
  for(const dish of covered){
    const plan=Apt.pantryPlan(dish),bounds={};
    let count=0;
    for(const {name,start,length,first,end} of groups){
      assert.equal(count,start);
      count+=length;
      if(!plan[name])continue;
      const [dx,dy,dz]=plan[name];
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(let j=first;j<end;j+=10){
        const point=[(groceries.data[j]-4.46)*1000+dx,groceries.data[j+1]*1000+dy,(groceries.data[j+2]-4)*1000+dz];
        for(let k=0;k<3;k++){
          lo[k]=Math.min(lo[k],point[k]);hi[k]=Math.max(hi[k],point[k]);
        }
      }
      assert.ok(lo[0]>6&&hi[0]<406&&lo[2]>140&&hi[2]<560,'blocked hinge '+dish+' '+name);
      bounds[name]=[lo,hi];
    }
    assert.equal(count,groceries.indices.length);
    for(const [a,b] of [['shrimp','salmon'],['chicken','beef']]){
      assert.ok(bounds[a][1][1]<bounds[b][0][1]||bounds[b][1][1]<bounds[a][0][1]);
    }
    for(const [a,b] of [['pumpkin','carrots'],['eggs','fruit'],['greens','salad']])if(bounds[a]&&bounds[b]){
      assert.ok(bounds[a][1][0]<bounds[b][0][0]||bounds[b][1][0]<bounds[a][0][0]);
    }
    const tray=({salmon:'salmon',chazuke:'salmon',beef:'beef',curry:'chicken',shrimp:'shrimp'})[dish];
    if(tray)assert.ok(bounds[tray][0][0]>200&&bounds[tray][0][1]>990&&bounds[tray][0][2]<152);
  }
  console.log('Elastic two-hand hug, return, nine meal arrangements and door clearances passed.');
}
function sameSeat(){
  const salt=6109;
  time.set(21000*1440+100);
  const controller=Apt.household(room,walk,time,salt);
  const {life}=controller,examples={};
  for(let d=21000;d<21100;d++)for(const a of Apt.routine(d,salt))examples[a.id]??=a;
  let count=0;
  for(const [from,a] of Object.entries(Apt.activities)){
    if(!['sofa','guest','desk'].includes(a.spot))continue;
    for(const [to,b] of Object.entries(Apt.activities)){
      if(a.spot!==b.spot||from===to)continue;
      time.set(examples[to].at+1);
      assert.equal(controller.scheduled().id,to);
      controller.jump(from);const cut=life.cutId;controller.resume();
      let complete=false;
      for(let i=0;i<450;i++){
        controller.advance(1/30);
        assert.equal(life.cutId,cut,'ordinary transitions must preserve the pose');
        assert.ok(hero.seat?.down>.999,from+' -> '+to+' left the cushion');
        if(life.scene.id===to&&life.phase==='stay'&&life.age>2.6){complete=true;break}
      }
      assert.ok(complete,from+' -> '+to+' failed to settle');
      count++;
    }
  }
  const expected=['sofa','guest','desk'].reduce((n,spot)=>{
    const size=Object.values(Apt.activities).filter(a=>a.spot===spot).length;
    return n+size*(size-1);
  },0);
  assert.equal(count,expected);
  console.log(count+' same-seat activity changes completed without standing up.');
}
function simulation(){
  const first=20813,days=24,salt=82452;
  time.set(first*1440);
  const {advance,life}=Apt.household(room,walk,time,salt);
  const scenes=new Set(),nights=new Set();
  const fps=20;
  let old,walked=0,sips=0,started=0;
  for(let f=0;f<days*3600*fps;f++){
    // The civil clock is tested independently above. Only update minutes
    // here so that the 24-day simulation does not recalculate every orbit.
    time.time=first*1440+f*.4/fps;
    const d=advance(1/fps);
    hero.walkPhase=d>0?(hero.walkPhase||0)+d*30/.95:null;
    if(d>0)walked+=d;
    if(life.sip>.97)sips++;
    assert.ok(Number.isFinite(d+hero.x+hero.z+hero.yaw));
    assert.ok(life.phase!=='walk'||life.age<25,'stuck walking to '+life.spot.name);
    if(f>0&&f%(3600*fps)===0)assert.equal(life.phase,'stay','midnight interrupted scene');
    if(['stay','outside','private'].includes(life.phase)){
      const key=life.scene.id;
      if(key!==old){
        if(key==='sleep'){
          const afterMidnight=time.time%1440;
          assert.ok(afterMidnight>0&&afterMidnight<75);
          nights.add(Math.floor(time.time/1440));
        }
        old=key;started++;scenes.add(key);
      }
    }
  }
  assert.equal(nights.size,days);
  assert.ok(sips>0&&walked>1000);
  assert.equal(scenes.size,Object.keys(Apt.activities).length);
  console.log(days+' days, '+started+' activities, '+walked.toFixed(0)+' m of walking. Every long rest began after midnight.');
}
// Shared model and pose fixture for the independent cloth regression test.
module.exports={Apt,room,walk,hero,time,raw,length,model,attribute,order,slot,bind,poseFrame,fingerSurface};
if(require.main===module)(async()=>{
  clockTests();weatherControls();await networkTests();debugMode();pathsAndPoses();upperBody();jawline();contacts();deviceContacts();wristsAndSounds();quietRooms();moments();dailyDetails();softGoodsAndPantry();sameSeat();simulation();
})().catch(e=>{console.error(e);process.exitCode=1});
