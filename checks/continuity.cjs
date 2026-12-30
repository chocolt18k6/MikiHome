'use strict';
// Reuse the real room, skeleton and both seating solvers without a browser.
// No weather requests, real localStorage or writes to character resources.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Apt,room,walk,time,hero,slot,poseFrame,bind,model,raw,length}=require('./companion.cjs');
const scripts=['home-state','home-continuity','home-continuity-items','home-album'];
vm.runInNewContext(scripts.map(name=>require('../tools/project.cjs').source(name)).join('\n'),{Apt});
const dt=1/30,day=20620,salt=4662;
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const host={setTimeout(){return 1},clearTimeout(){}};
memory.set('miki.home.life.v1',JSON.stringify({v:1,seed:salt}));
const reload=()=>Apt.homeStore=Apt.createHomeStore(storage,host);
const write=()=>{Apt.homeStore.flush();return memory.get('miki.home.life.v1')};
const near=(a,b,tol=.00001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const ids=rows=>rows.map(e=>e.id);
const events=(d=day)=>Apt.routine(d,salt,time);
function weather(){
  const cases={sun:{},heat:{temp:32},cold:{temp:4},mist:{mist:.8},rain:{rain:.41},
    storm:{rain:.93},snow:{snow:.65}};
  const seen=new Set(),counts={};
  let sampled=0,nights=0;
  for(const [name,sky] of Object.entries(cases)){
    const w={cloud:.14,rain:0,snow:0,mist:.14,temp:18,...sky};
    const clock={weatherAt:()=>w,offset:540};
    const tally=counts[name]={view:0,sunset:0,homeWash:0,walked:0,washedOut:0};
    for(let d=day;d<day+365;d++){
      const list=Apt.routine(d,salt,clock),base=Apt.routine(d,salt);
      assert.equal(JSON.stringify(list),JSON.stringify(Apt.routine(d,salt,clock)));
      assert.equal(list[0].id,'sleep');
      assert.ok(list[0].at%1440>0&&list[0].at%1440<=51);nights++;
      const meals=l=>Array.from(l.filter(e=>e.id==='dine'),e=>e.at);
      assert.deepEqual(meals(list),meals(base));
      assert.equal(meals(list).length,3);
      assert.equal(list.filter(e=>e.id==='sleep').length,1);
      const dinner=meals(list)[2];
      const gone=ids(list).includes('out');
      const wash=list.some(e=>e.at===dinner-37&&e.id==='wash');
      tally.walked+=+gone;tally.washedOut+=+(wash&&gone);tally.homeWash+=+(wash&&!gone);
      let book;
      for(const [i,e] of list.entries()){
        if(i){
          assert.ok(e.at-list[i-1].at>=8,e.id+' overlaps '+list[i-1].id);
          assert.notEqual(e.id,list[i-1].id);
        }
        if(['window','sillView','floor'].includes(e.id))tally.view++;
        if(Apt.activities[e.id].pose==='read'){
          const where=Apt.activities[e.id].spot;
          if(book&&book.until>e.at)assert.equal(where,book.where,'book moved between rooms');
          book={where,until:(list[i+1]?.at??e.at)+410};
        }
        if(e.reason==='sunset')tally.sunset++;
        tally[e.id]=(tally[e.id]||0)+1;seen.add(e.id);sampled++;
        assert.ok(Apt.activities[e.id]);
      }
      if(name==='sun')assert.ok(['reach','sway'].includes(list[2].id));
      if(['storm','snow','rain','heat'].includes(name))assert.ok(!gone);
    }
  }
  assert.equal(seen.size,Object.keys(Apt.activities).length);
  assert.ok(counts.heat.soda>counts.sun.soda*2);
  assert.ok(counts.cold.sillTea>counts.sun.sillTea*2);
  assert.ok(counts.rain.sillTea>counts.sun.sillTea*2);
  assert.ok(counts.storm.sofaPillow>counts.sun.sofaPillow*3);
  assert.ok(counts.snow.view>counts.storm.view*3);
  assert.ok(counts.sun.sunset>50&&!counts.rain.sunset);
  const c=counts.sun;
  assert.ok(c.homeWash/(365-c.walked)>.25&&c.homeWash/(365-c.walked)<.55);
  assert.ok(c.washedOut/c.walked>.54&&c.washedOut/c.walked<.8);
  const look=Apt.weatherBeat({weather:{snow:1},scene:Apt.activities.sillView},1);
  assert.equal(look.beat,'look');
  console.log(sampled+' appointments in '+nights+' weather days: all activities, three meals, late sleep and seasonal preferences.');
}
function schedule(){
  reload();
  time.setWeather('sun');
  const out=Array.from({length:18},(_,i)=>events(day+i)).flat().find(e=>e.id==='out');
  assert.ok(out);
  time.set(out.at+1);
  const h=Apt.household(room,walk,time,salt),{life}=h;
  assert.equal(life.scene.id,'out','stored seed must survive a hidden arrival');
  const cut=life.cutId,seconds=life.seconds;
  for(const mode of ['heavyRain','sun','heavySnow','rain']){
    time.setWeather(mode);h.advance(.1);
    assert.equal(life.scene.id,'out');assert.equal(life.phase,'outside');
    assert.equal(life.weather,time.weather);assert.equal(life.now,time.time);
    assert.equal(life.cutId,cut);
  }
  near(life.seconds,seconds+.4);
  h.jump();
  assert.notEqual(life.scene.id,'out','explicit seek should use the newly selected weather');
  for(const a of Object.values(h.spots))for(const b of [h.spots.bench,h.spots.island]){
    assert.ok(h.paths.plan(a,b)&&h.paths.plan(b,a),a.name+' / '+b.name);
  }
  time.set(day*1440+1439);h.jump();const last=life.scene.id;
  time.set(day*1440+1440.1);h.advance(dt);
  assert.equal(life.scene.id,last);assert.equal(life.phase,'stay');
  h.skip();assert.equal(life.scene.id,'sleep');
  time.setWeather('auto');
  console.log('Reopened outing, weather switches, both new stops and crossing midnight passed.');
}
// Measure the animated skin against each half of the book. Measuring against
// the spine or a wrist origin misses a detached hand during the fold.
function bookContact(){
  const names=model.skins[0].joints.map(j=>model.nodes[j].name);
  const attrs=model.meshes.find(m=>m.name==='Porcelain').primitives[0].attributes;
  function read(i){
    const a=model.accessors[i],v=model.bufferViews[a.bufferView];
    const Type=a.componentType===5121?Uint8Array:Float32Array;
    return new Type(raw.buffer,raw.byteOffset+28+length+v.byteOffset+(a.byteOffset||0),
      a.count*(a.type==='VEC3'?3:4));
  }
  const xyz=read(attrs.POSITION),joints=read(attrs.JOINTS_0),weights=read(attrs.WEIGHTS_0);
  const tips={L:[],R:[]};
  for(let i=0;i<xyz.length/3;i++){
    const k=4*i,bone=names[joints[k]];
    if(/^(Thumb|Index|Middle|Ring|Little)3\./.test(bone))tips[bone.at(-1)].push([xyz.subarray(i*3,i*3+3),k]);
  }
  const {transform,add,mul}=Apt;
  return (actor,frame,side)=>{
    const boards=[];
    Apt.showTraceBook(hero,(name,m)=>{
      if(name==='leftLeaves'||name==='rightLeaves')boards.push([name==='leftLeaves'?.081:-.081,m]);
    },null,hero.life.props[0].model);
    assert.equal(boards.length,2);
    let min=1;
    for(const [p,k] of tips[side]){
      let v=[0,0,0];
      for(let j=k;j<k+4&&weights[j];j++)v=add(v,mul(transform(frame.subarray(16*joints[j]),p),weights[j]));
      const w=transform(actor,v);
      for(const [x,m] of boards){
        const local=i=>m[i]*(w[0]-m[12])+m[i+1]*(w[1]-m[13])+m[i+2]*(w[2]-m[14]);
        min=Math.min(min,Math.max(Math.abs(local(0)-x)-.081,Math.abs(local(4))-.1135,Math.abs(local(8)-.0035)-.0125));
      }
    }
    return min;
  };
}
function transfers(){
  time.set(day*1440+849);time.paused=true;
  const h=Apt.household(room,walk,time,salt),{life}=h;
  const saved=write();
  h.setTracePreview(true);
  const contact=bookContact();
  let count=0,maxGap=0;
  const variants={sofaBook:'book',sofaProne:'book',sillRead:'book',sillTea:'tea',
    sofaCookie:'snack',sofaChips:'snack',soda:'soda',out:'bag'};
  for(const [scene,kind] of Object.entries(variants)){
    h.preview(scene,true);
    let picked=false,placed=false,landed=false,previous;
    for(let i=0;i<2000;i++){
      const d=h.advance(dt);
      hero.walkPhase=d>0?(hero.walkPhase||0)+d*30/.95:null;
      if(life.scene.id!==scene||placed&&!life.transfer)break;
      if(life.phase==='stay'&&life.age>11.12&&life.preview)h.resume();
      const a=life.transfer;
      if(!a&&life.phase!=='stay'){previous=null;continue}
      const {actor,frame}=poseFrame(dt,Math.floor(life.seconds*24)%240);
      const bone=n=>frame.subarray(16*slot(n),16*slot(n)+16);
      const at=n=>Apt.transform(actor,Apt.transform(bone(n),bind.get(slot(n)*16)));
      if(!a||a.travel){previous=null;continue}
      assert.equal(a.kind,kind);count++;
      assert.ok(frame.every(Number.isFinite));
      for(const s of ['.L','.R'])for(const name of ['UpperArm','Forearm','Hand']){
        const b=name+s,m=bone(b);
        if(previous){
          const old=previous(b);let trace=0;
          for(const j of [0,1,2,4,5,6,8,9,10])trace+=old[j]*m[j];
          const turn=Math.acos(Apt.clamp((trace-1)/2,-1,1));
          assert.ok(turn<.69,scene+' '+b+' rolled '+turn+' at '+life.age);
        }
      }
      previous=bone;
      if(a.take)picked=true;
      else placed=true;
      const t=a.take?a.len-life.age:life.age;
      if(kind==='book'&&t<a.release&&i%3===0){
        const depth=contact(actor,frame,scene==='sofaProne'?'R':'L');
        assert.ok(depth<.008,scene+' lost the cover at '+t+', gap '+depth);
        maxGap=Math.max(maxGap,depth);
      }
      if(Math.abs(t-a.release)<dt*.51){
        assert.ok(life.props.length);
        const m=life.props[0].model,goal=Apt.traceLanding(a);
        for(let j=0;j<16;j++)near(m[j],goal[j],.0013);
        const hand=scene==='sofaProne'?'.R':'.L';
        const contact=Apt.transform(m,kind==='bag'?[0,.335,0]:[0,0,0]);
        const finger=at('Middle3'+hand);
        assert.ok(Math.hypot(...Apt.sub(contact,finger))<(kind==='book'?.127:.076),
          scene+' lost contact before setting down');
        const drawn=[];
        Apt.drawContinuity(hero,id=>drawn.push(id));
        const name=kind==='book'?'binding':kind==='bag'?'shoppingBag':life.scene.prop;
        assert.ok(!drawn.includes(name),scene+' duplicated a held object');
        landed=true;
      }
    }
    assert.ok(placed&&landed,scene+' never landed');
    if(kind!=='soda'&&kind!=='bag')assert.ok(picked,scene+' never collected');
    assert.ok(life.traces[kind],scene+' left no trace');
  }
  for(const [shot,kind,name] of [['shelve','book','binding'],['setTea','tea','porcelain']]){
    for(let repeat=0;repeat<2;repeat++){
      h.inspect(shot);assert.equal(life.closeUp,shot);
      for(const aspect of [9/16,16/9]){
        const cam=Apt.fixedView(Apt.closeUpView(shot,hero),aspect);
        assert.ok(cam.vp.every(Number.isFinite));
      }
      for(let i=0;i<150;i++){h.advance(dt);poseFrame(dt)}
      assert.equal(life.phase,'placed');assert.ok(life.traces[kind]);
      assert.equal(life.props.length,0);
      const shown=[];
      Apt.drawContinuity(hero,(id,m)=>{assert.ok(m.every(Number.isFinite));shown.push(id)});
      assert.equal(shown.filter(id=>id===name).length,1,'exactly one '+name);
    }
    const target=h.scheduled().id,cut=life.cutId;
    h.resume();
    for(let i=0;i<1100;i++){
      h.advance(dt);
      if(life.scene.id===target&&['stay','outside','private'].includes(life.phase)&&life.age>.5)break;
    }
    assert.equal(life.scene.id,target,shot+' did not resume the appointment');
    assert.ok(['stay','outside','private'].includes(life.phase),shot+' stuck in '+life.phase);
    assert.equal(life.cutId,cut,'resuming the close-up must not teleport');
  }
  h.setTracePreview(false);
  for(let i=0;i<10;i++)h.advance(dt);
  assert.equal(write(),saved,'debug or preview changed the real room');
  time.paused=false;
  console.log(count+' frames of pickups and releases. Maximum book gap '+(maxGap*1000).toFixed(1)+' mm. Both close-ups resumed.');
}
function persistence(){
  const key='miki.home.life.v1';
  const start=(data={})=>{
    memory.set(key,JSON.stringify({v:1,seed:salt,...data}));
    reload();
    return Apt.household(room,walk,time,salt);
  };
  time.setWeather('sun');
  const reading=events().find(e=>e.id==='sofaBook');
  time.set(reading.at+1);
  const h=start();
  assert.equal(h.life.scene.id,'sofaBook');
  for(let i=0;i<30;i++){h.advance(dt);poseFrame(dt)}
  time.set(h.life.next.at+.01);
  for(let i=0;i<350&&!h.life.traces.book;i++){h.advance(dt);poseFrame(dt)}
  const saved=write(),data=JSON.parse(saved);
  assert.equal(data.traces.items.book.where,'sofa');
  const before=data.traces.items.book.left;
  assert.ok(before>400);
  // Reload at an earlier simulated time, with twenty real minutes elapsed.
  data.traces.stamp=Date.now()-1200000;
  time.set(day*1440+560);
  const resumed=start(data),live=write(),{life}=resumed;
  near(life.traces.book.end,before-20,.01);
  resumed.setTracePreview(true);resumed.inspect('setTea');
  for(let i=0;i<180;i++)resumed.advance(dt);
  assert.ok(life.traces.tea);
  resumed.setTracePreview(false);resumed.resume();
  for(let i=0;i<1000&&life.scene.id!=='sillNS';i++)resumed.advance(dt);
  assert.equal(life.scene.id,'sillNS');assert.ok(life.traces.book&&!life.traces.tea);
  assert.equal(write(),live,'leaving debug copied a prop into the saved room');
  time.set(time.time+30);resumed.advance(dt);
  near(JSON.parse(write()).traces.items.book.left,before-50,.01);
  time.set(time.time+401);resumed.advance(dt);
  assert.ok(!life.traces.book&&!JSON.parse(write()).traces.items.book);
  time.setWeather('heavySnow');
  const tea=Array.from({length:15},(_,i)=>events(day+i)).flat().find(e=>e.id==='sillTea');
  time.set(tea.at-.001);
  const drink=start({traces:{version:1,stamp:Date.now(),items:{tea:{where:'guest',left:74,value:.736}}}});
  near(Apt.traceWarmth(drink.life),.736,.001);
  time.set(tea.at+.01);
  let fetched=false;
  for(let i=0;i<1000;i++){
    drink.advance(dt);
    if(drink.life.phase==='collect'&&drink.life.scene.id==='sillTea'){
      near(drink.life.transfer.value,.736);
      near(Apt.hotCup(drink.life).fill,.736);
      fetched=true;
    }
    if(drink.life.phase==='stay'&&drink.life.scene.id==='sillTea')break;
  }
  assert.ok(fetched);
  near(Apt.hotCup(drink.life).fill,.736);
  for(let i=0;i<320;i++)drink.advance(dt);
  const remaining=Apt.hotCup(drink.life).fill;
  assert.ok(remaining<.736&&remaining>.68);
  time.set(drink.life.next.at+.1);
  for(let i=0;i<500&&!drink.life.traces.tea;i++)drink.advance(dt);
  near(drink.life.traces.tea.value,remaining);
  near(Apt.traceWarmth(drink.life),remaining);
  time.set(time.time+26);drink.advance(dt);
  assert.equal(Apt.traceWarmth(drink.life),0);
  assert.ok(drink.life.traces.tea,'a cold cup should still be on the sill');
  time.setWeather('sun');
  data.traces.stamp=Date.now()-24*3600000;
  assert.ok(!start(data).life.traces.book);
  const traces={version:1,stamp:Date.now(),items:{
    book:{where:'missing',left:442},tea:{where:'guest',left:'foo'},
    bag:{where:'bakery',left:132},soda:{where:'island',left:88},table:{where:'diningWN',left:12},
    pillow:{where:'sofa',left:170,value:9},quilt:{where:'master',left:67,value:.6}
  }};
  time.set(events().find(e=>e.id==='fridge').at+2);
  const cleaned=start({traces});
  assert.deepEqual(Object.keys(cleaned.life.traces).sort(),['bag','pillow','quilt','soda','table']);
  const fold=Apt.traceRelax(cleaned.life,'quilt');
  assert.ok(fold>0&&fold<=.6);assert.equal(cleaned.life.traces.pillow.value,1);
  cleaned.advance(dt);
  assert.deepEqual(Object.keys(cleaned.life.traces).sort(),['pillow','quilt']);
  time.set(time.time+36);cleaned.advance(dt);
  assert.ok(Apt.traceRelax(cleaned.life,'quilt')<fold);
  Apt.homeStore=Apt.createHomeStore({getItem(){throw Error('denied')}},host);
  assert.equal(Apt.homeStore.available,false);
  const tmp=Apt.household(room,walk,time,salt);
  tmp.inspect('shelve');
  for(let i=0;i<180;i++)tmp.advance(dt);
  assert.ok(tmp.life.traces.book&&!Apt.homeStore.section('traces').items);
  start();
  console.log('Reload, cooling tea, retained fill, natural cleanup, preview isolation, invalid records and unavailable storage passed.');
}
function timeline(){
  const days=24,first=20813,fps=12;
  time.setWeather('auto');time.set(first*1440);
  reload();
  const h=Apt.household(room,walk,time,salt),{life}=h;
  const seen=new Set(),nights=new Set(),motions=new Set();
  let last,arrivals=0;
  for(let f=0;f<days*3600*fps;f++){
    time.time=first*1440+f*.4/fps;
    if(f%(fps*60)===0)time.weather=time.weatherAt(time.time);
    const d=h.advance(1/fps);
    assert.ok(Number.isFinite(d+hero.x+hero.z+hero.yaw));
    assert.ok(life.phase!=='walk'||life.age<25,'no path to '+life.spot.name);
    if(life.transfer&&!life.transfer.travel)assert.ok(life.age<=life.transfer.len,'stuck transferring');
    if(f&&f%(3600*fps)===0)assert.equal(life.phase,'stay','interrupted at midnight');
    if(['stay','private','outside'].includes(life.phase)&&last!==life.scene.id){
      last=life.scene.id;arrivals++;motions.add(last);
      if(last==='sleep'){
        assert.ok(time.time%1440>0&&time.time%1440<75);
        nights.add(Math.floor(time.time/1440));
      }
    }
    for(const k in life.traces){
      assert.ok(life.traces[k].end>life.traceTime);
      seen.add(k);
    }
  }
  assert.equal(nights.size,days);
  assert.deepEqual([...seen].sort(),['bag','book','pillow','quilt','snack','soda','table','tea']);
  assert.ok(write().length<4096);
  console.log(days+' days, '+motions.size+' activities, '+arrivals+' arrivals, all eight traces, no interrupted nights.');
}
weather();schedule();transfers();persistence();timeline();
