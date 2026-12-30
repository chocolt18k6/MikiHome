'use strict';
// A day keeps its appointments. The weather can change what she does with
// the time in between, without resampling the timetable on every frame.
(()=>{
  const {clamp,seed}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const P=1440;
  const weather=w=>{
    if(w.snow>.028)return 'snow';
    if(w.rain>.79)return 'storm';
    if(w.rain>.028)return 'rain';
    if(w.mist>.61)return 'mist';
    if(w.temp>=27)return 'hot';
    if(w.temp<=9)return 'cold';
    return w.cloud<.39?'sun':'cloud';
  };
  // Seed only the first fixation. Subsequent looks, blinks, pauses and
  // hand contacts remain on the ordinary gesture planner's clock.
  Apt.weatherBeat=(life,salt)=>{
    if(!life.weather)return;
    const {scene,minute,weatherReason:reason}=life;
    const sky=weather(life.weather),r=seed(salt^0xe166bb99);
    const wet=sky==='rain'||sky==='storm'||sky==='snow';
    if(scene.id==='sillRead'&&wet&&r()<.84)
      return {beat:'distance',age:18.45+r()*1.6};
    if(scene.pose==='view'||scene.pose==='floor'){
      if(reason==='sunset'||sky==='snow'||sky==='mist')return {beat:'look',age:3.7+r()*3.3};
      if(wet||reason==='sunrise')return {beat:r()<.62?'look':'settle',age:5+r()*6};
    }
    if(scene.pose==='watch'&&!scene.pillow&&(minute>=1300||minute<60)&&r()<.71)
      return {beat:scene.curl||scene.lying?'doze':'yawn',age:8+r()*10};
  };
  // Use this date's light, including the civil offset used by offline mode.
  // The orange sky lasts long enough for an unhurried walk to the glass.
  function evening(start,time){
    if(!Apt.ephemeris)return null;
    const offset=time.offset??540;
    let lo=900,hi=1200;
    for(let i=0;i<9;i++){
      const m=(lo+hi)/2;
      if(Apt.ephemeris(start+m-offset,offset).sun[1]>.036)lo=m;
      else hi=m;
    }
    const at=start+Math.round(hi),w=time.weatherAt(at);
    return w.cloud<.62&&w.mist<.46&&w.rain+w.snow<.024?at:null;
  }
  Apt.weatherAgenda=(base,time,salt)=>{
    if(!time?.weatherAt||!base.length)return base;
    const day=Math.floor(base[0].at/P),start=day*P;
    const [breakfast,lunch,dinner]=base.filter(e=>e.id==='dine').map(e=>e.at);
    if(!dinner)return base;
    const dusk=evening(start,time);
    const fixed=new Set(['sleep','dine','wash','wc','bath','fridge']);
    const output=[];
    let usedDusk=false;
    for(let i=0;i<base.length;i++){
      const e=base[i],at=e.at,end=base[i+1]?.at??(start+P+12);
      if(at===dinner-37){
        const walked=output.some(q=>q.id==='out');
        if(seed(Math.imul(at^salt,0x61c88647))()<(walked?.68:.4)){
          output.push({at,id:'wash'});continue;
        }
      }
      if(fixed.has(e.id)){output.push(e);continue}
      const random=seed(Math.imul(at^salt,0x83d2e4fd));
      const w=time.weatherAt(at),sky=weather(w),clear=w.cloud<.39&&!w.rain&&!w.snow;
      const bad=sky==='snow'||sky==='storm'||sky==='rain';
      const warm=sky==='hot',cold=sky==='cold'||sky==='snow';
      const prev=output.at(-1)?.id;
      const pick=choices=>{
        const ok=choices.filter(id=>id!==prev&&id!==base[i+1]?.id);
        return ok.length?ok[Math.floor(random()*ok.length)]:e.id;
      };
      let id=e.id,reason='';
      const prefer=(chance,choices,because=sky)=>{
        if(chance<1&&random()>=chance)return;
        id=pick(choices);reason=because;
      };
      if(at<breakfast){
        if(clear)prefer(1,['reach','reach','sway'],'sunrise');
        else if(cold||bad)prefer(.85,['shoulder','sway']);
      }else if(at-breakfast<41){
        if(sky==='snow')prefer(1,['sillTea','sillView']);
        else if(sky==='storm')prefer(1,['sillTea','coffee']);
        else if(cold||sky==='rain')prefer(.91,['sillTea','coffee','sillTea']);
        else if(clear)prefer(.81,['coffee','window','floor'],'sunrise');
      }else if(at>start+1400){
        // Preserve a single quiet, uninterrupted activity across midnight.
        prefer(.73,bad||cold?['sofaCurl','sillRead','sofaBook']:['sillSide','sofaBook','sofaProne','sillRead'],'late');
      }else if(at>start+1260){
        if(sky==='storm')prefer(.88,['sofaListen','sofaPillow','sofaCurl']);
        else if(warm&&end-at<40)prefer(.74,['soda','window']);
        else if(cold||bad)prefer(.68,['sillTea','sofaBook','sofaListen']);
        else if(end-at>40)prefer(.29,['sillRead','sofaListen','sofaFilmSide'],'late');
      }else if(at>dinner){
        if(sky==='storm')prefer(1,['sofaPillow','sofaCurl','sofaPillow']);
        else if(cold||bad)prefer(.77,['sofaPillow','sofaFilmSide','sofaCurl']);
      }else if(e.id==='out'){
        // An approaching downpour matters as much as the sky at the door.
        const later=time.weatherAt(at+(end-at)*.63);
        if(bad||later.rain>.21||later.snow>.03||w.temp>=31||w.temp<=2)
          prefer(1,sky==='storm'?['sofaPillow','study','sofaListen']:
            warm?['deskPC','sillNS','napSide']:['sillRead','study','sillTea','sofaBook']);
      }else if(dusk&&!usedDusk&&dusk>=at-5&&dusk<end-6&&end-at<=38){
        prefer(1,['window','sillView','floor'],'sunset');usedDusk=true;
      }else if(end-at<=38){
        if(sky==='storm')prefer(.84,['sofaCookie','sofaPillow','sofaListen']);
        else if(sky==='snow')prefer(.94,['sillTea','sillView','window']);
        else if(warm)prefer(.86,['soda','soda','sway','window']);
        else if(cold||sky==='rain')prefer(.73,['sillTea','coffee','sofaCookie']);
        else if(sky==='mist')prefer(.49,['sillView','coffee']);
      }else if(sky==='storm')prefer(.82,['sofaListen','sofaPillow','study','sofaCurl']);
      else if(sky==='snow')prefer(.72,['sillView','sillRead','sofaPillow','sillTea']);
      else if(sky==='rain')prefer(.56,['sillRead','study','napSide','sofaBook','sofaProne']);
      else if(warm&&at>lunch&&at<lunch+140)prefer(.68,['napSide','nap','sillNS','soda']);
      else if(cold)prefer(.37,['sillTea','sofaPillow','sofaBook','sillRead']);
      if(id===prev)id=pick(['text','stroll','sofaPhone','sillRead']);
      output.push(reason?{at,id,reason}:{at,id});
      // Let her interrupt a long afternoon block for a sunset, but never
      // interrupt a meal or errand, or insert a tiny sliver of activity.
      if(dusk&&!usedDusk&&id!=='out'&&at<dusk-38&&end>dusk+9&&end<dinner&&
         !['window','floor','sillView'].includes(id)){
        const begin=Math.max(dusk-10,end-34);
        if(begin<=dusk+4){
          output.push({at:begin,id:pick(['sillView','floor','window']),reason:'sunset'});
          usedDusk=true;
        }
      }
    }
    // The same book cannot jump between the sofa and the window shelf.
    // While it is still out she returns there to read the next few pages.
    // Plan this once so the choice survives picking it up or reloading.
    let reading;
    for(const [i,e] of output.entries()){
      if(!['sofaBook','sofaProne','sillRead'].includes(e.id))continue;
      if(reading&&e.at<reading.until){
        const previous=output[i-1]?.id;
        if(reading.window){
          if(previous==='sillRead'){
            e.id=output[i+1]?.id==='sillView'?'sillPhone':'sillView';
            continue;
          }
          e.id='sillRead';
        }else if(e.id==='sillRead'||previous===e.id){
          e.id=previous==='sofaBook'?'sofaProne':'sofaBook';
        }
      }
      reading={window:e.id==='sillRead',until:(output[i+1]?.at??e.at)+lifetime.book};
    }
    return Apt.planSnapshot?.(output,time,salt)??output;
  };

  // Records contain only simulation minutes, named locations and a small
  // variant. No camera state, meshes, rendered frames or animation clocks.
  const lifetime={poster:4320,book:410,tea:74,snack:188,soda:231,bag:222,pillow:263,quilt:96,table:46,
    shelved:2880,drying:96,washed:113,folded:167,pantry:143,provisions:1264};
  const valid={poster:['landscape',...Object.keys(Apt.posters)],book:['sofa','guest'],tea:['guest'],snack:['cookies','crisps'],soda:['island'],
    bag:['bakery','citrus','flowers','parcel'],pillow:['sofa'],quilt:['master'],table:['diningWN'],
    shelved:['lowShelf','lowShelfTurned'],drying:['sink'],washed:['sink'],folded:['laundryAt'],pantry:['cookies','crisps'],provisions:['flowers','bakery','citrus']};
  function readStore(store,stamp){
    const items={};
    if(store?.version!==1||!Number.isFinite(store.stamp))return items;
    // Startup can jump back several simulated hours. Rebase remaining
    // lifetimes against actual time away from the page just once.
    const away=Math.max(0,(stamp-store.stamp)/60000);
    for(const [kind,variants] of Object.entries(valid)){
      const item=store.items?.[kind];
      if(!item||!variants.includes(item.where)||!Number.isFinite(item.left))continue;
      const left=Math.min(lifetime[kind],item.left)-away;
      if(left>0||kind==='poster')items[kind]={where:item.where,end:Math.max(0,left),value:Number.isFinite(item.value)?clamp(item.value):0};
    }
    return items;
  }
  const kindOf=scene=>({read:'book',tea:'tea',snack:'snack',soda:'soda',out:'bag'})[scene.pose];
  const handTime={book:3.87,tea:2.85,snack:2.96,soda:2.57,bag:2.78};
  Apt.homeContinuity=(life,time,spots)=>{
    const store=Apt.homeStore?.section?.('traces');
    const real={items:readStore(store,Date.now()),now:0};
    let debug=false,temporary,working=real,last=time.time,saved=0,manual=false;
    let cleaned=false;
    spots.island={name:'island',x:1.756,z:1.854,yaw:0};
    spots.bench={name:'bench',x:-.749,z:4.35,yaw:-1.485};
    function write(){
      if(!store||working!==real)return;
      const items={};
      for(const [kind,{where,end,value}] of Object.entries(real.items)){
        if(end>real.now||kind==='poster')items[kind]={where,value,left:Math.max(0,end-real.now)};
      }
      saved=real.now;
      Object.assign(store,{version:1,stamp:Date.now(),items});
      Apt.homeStore.changed?.();
    }
    function select(){
      if(debug||manual){
        temporary??={items:{...real.items},now:real.now};
        working=temporary;
      }else{working=real;temporary=null}
      life.traces=working.items;life.traceTime=working.now;
      last=time.time;
    }
    function setTracePreview(enabled){
      if(debug===!!enabled)return;
      debug=!!enabled;
      // A hand-off begun in a preview can still be winding down after
      // leaving the panel. Keep that action in the temporary room.
      if(!debug&&(life.transfer||life.task))manual=true;
      select();
    }
    function remove(...kinds){
      let changed=false;
      for(const k of kinds)if(working.items[k]){
        delete working.items[k];changed=true;
      }
      if(changed)write();
    }
    function put(kind,where,value=0,duration=lifetime[kind]){
      working.items[kind]={where,end:working.now+duration,value};
      write();
    }
    function start(){
      manual=!!life.preview;
      select();cleaned=false;
      life.transfer=life.waitingItem=null;
      life.received=life.openCan=false;
      life.weather=time.weather;life.now=time.time;
      if(life.scene.pose==='read')remove('shelved');
      if(life.scene.pose==='tea')remove('washed');
      if(life.scene.pose==='snack')remove('pantry');
      if(life.scene.pose==='meal')remove('drying');
      if(life.scene.id==='unpack'||life.scene.id==='foldLinen')remove('folded');
      life.teaStart=life.scene.pose==='tea'&&!life.preview?itemFor('tea').value:1;
    }
    function tick(){
      const step=clamp(time.time-last,0,P);
      last=time.time;working.now+=step;
      life.traceTime=working.now;
      if(step){
        let dirty=false,any=false;
        for(const kind in working.items){
          if(kind==='poster'){
            // Here end means eligible for a change, never an expiry date.
            if(working.items.poster.end>working.now&&working.now-saved>=120)any=true;
            continue;
          }
          if(life.task?.kind===kind){any=true;continue}
          if(working.items[kind].end<=working.now){delete working.items[kind];dirty=true}
          else any=true;
        }
        if(dirty||any&&working.now-saved>=15&&working===real)write();
      }
      if(cleaned)return;
      if(life.phase==='stay'&&life.age>1.1||life.phase==='private'&&life.age>1.1){
        cleaned=true;
        const {id}=life.scene;
        if(id==='fridge'&&!life.housework)remove('soda','bag','table');
        if(id==='dine'||id==='work')remove('table');
        if(!life.housework&&id==='dine')remove('snack','soda');
        if(id==='bath'||id==='sleep')remove('tea','snack','soda','table','bag');
        if(id==='sleep')remove('quilt');
        if(id==='sofaPillow')remove('pillow');
      }
    }
    function itemFor(kind){
      const {scene}=life,existing=working.items[kind];
      const where=kind==='snack'?scene.prop:kind==='soda'?'island':kind==='bag'?
        life.visit?.bag||(life.weather?.temp>=24?'citrus':life.weather?.temp<12?'bakery':'flowers'):scene.spot;
      const prior=existing?.where===where?existing:null;
      const value=kind==='tea'?(prior?.value>.35?prior.value:1):prior?.value??(kind==='book'?.35:0);
      return {kind,where,value};
    }
    function prepare(){
      const kind=kindOf(life.scene);
      if(kind==='tea'||kind==='snack'||kind==='book')life.waitingItem=itemFor(kind);
      if(kind==='tea')life.teaStart=life.hotLevel=life.waitingItem.value;
    }
    function setTransfer(take=false,travel=false){
      const kind=kindOf(life.scene);
      if(!kind)return null;
      const item=life.waitingItem||itemFor(kind);
      const len=handTime[kind]+(life.scene.prone?1.65:0);
      const release=kind==='book'?2.53:kind==='tea'?1.58:kind==='snack'?1.73:1.42;
      const source=!take&&kind!=='soda'&&life.props.find(p=>p.id===life.scene.prop)?.model;
      life.waitingItem=null;
      life.transfer={...item,take,travel,len,release,source:source?Array.from(source):null};
      if(kind==='tea'&&!take)life.transfer.value=life.hotLevel;
      if(kind==='snack'&&!take)life.transfer.value=1;
      if(kind==='book'&&!take){
        const pages=Math.floor((life.plan.read(life.gestureStart).clock+2)/16.2);
        life.transfer.value=(item.value+.013*pages)%.95;
      }
      if(kind==='soda')life.openCan=true;
      remove(kind);
      return life.transfer;
    }
    function pickup(){
      prepare();
      return life.waitingItem&&setTransfer(true);
    }
    function progress(){
      const a=life.transfer;
      const t=a.take?a.len-life.age:life.age;
      return 1-smooth((t-a.release-.22)/(a.len-a.release-.22));
    }
    function finish(){
      const {transfer:a,scene}=life;
      if(a&&!a.take)put(a.kind,a.where,a.value);
      life.transfer=null;
      life.waitingItem=null;
      if(scene.pillow)put('pillow','sofa',.7+.3*Math.sin(life.seconds*.127));
      if(scene.id==='sleep')put('quilt','master',.72+.25*Math.cos(life.seconds*.113));
      if(scene.id==='dine')put('table','diningWN');
    }
    return {tick,start,setTracePreview,prepare,pickup,progress,finish,put,remove,
      startBag:()=>setTransfer(false,true),
      leave:()=>setTransfer(false)};
  };

  // Use a short release on the animation clock. Later settling is tied to
  // elapsed civil minutes so pausing the clock does not tidy the apartment.
  Apt.traceWarmth=life=>{
    if(life.transfer?.kind==='tea')return life.transfer.value;
    const rec=life.traces?.tea;
    if(!rec)return life.waitingItem?.kind==='tea'?life.waitingItem.value:0;
    const age=lifetime.tea+life.traceTime-rec.end;
    return rec.value*(1-smooth(age/24));
  };
  Apt.traceRelax=(life,key)=>{
    const rec=life.traces?.[key];
    if(!rec)return 0;
    const age=lifetime[key]+life.traceTime-rec.end;
    const rest=smooth((lifetime[key]-age)/(.68*lifetime[key]));
    const job=life.task;
    const smoothing=job?.kind===key&&job.arrived?smooth((life.age-.842)/5.52):0;
    return rec.value*rest*(1-smoothing);
  };
})();
