'use strict';
// The agenda chooses intentions. This controller completes approaches, rolls,
// getting up, doorway crossings and prop hand-offs on a separate real clock.
Apt.household=(room,walk,time,salt=Math.floor(Math.random()*4294967296),daily,{startAtHome=false}={})=>{
  const {PI,mix,clamp,activities}=Apt,{hero,orbit}=walk;
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const spots=Apt.homeSpots(room),paths=Apt.homePaths(room);
  const life=hero.life={scene:null,spot:null,cutId:0,seconds:0,phase:'stay',age:0,weight:0,
    blackout:0,fridge:0,entry:0,handle:0,hidden:false,away:false,private:false,carry:0,sip:0,
    doors:room.doors.map(()=>0),props:[],preview:'',next:null,departure:null,screen:'',powered:false,remote:0,room:'living',
    minute:time.time%1440,now:time.time,weather:time.weather,blinkSeed:salt^0x715879,closeUp:''};
  const continuity=Apt.transferHands&&Apt.homeContinuity?.(life,time,spots);
  const outings=Apt.homeOutings?.(life,time,salt,daily,startAtHome);
  const focus=Apt.focusSession?.(life,time);
  const housework=continuity&&Apt.homeHousework?.(life,time,salt,spots,continuity);
  life.housework=!!housework;
  let request,active=null,route=[],lastStop,random;
  let calendar=Apt.calendar(time,salt,life,startAtHome);
  const scheduled=()=>calendar.scheduled(active);
  let fromWeight=0,delay=0,carrying=false,gameWait=0;
  function choose(){
    if(life.preview)return request;
    const normal=scheduled();
    return focus?focus.choose(normal,active):normal;
  }
  function pick(keys,draw=random){
    const choices=keys.filter(k=>k!==lastStop);
    return spots[choices[Math.floor(draw()*choices.length)]];
  }
  const where=()=>life.away?'outside':life.private?'private':roomAt(hero);
  function roomAt({x,z}){
    if(x<.25){
      if(z<-.08)return x<-2.47?'bed':'studio';
      return 'hall';
    }
    return z>1.84||(z>-.4&&x>1.75)?'kitchen':'living';
  }
  const stroll=['mat','window','studio','counter','bedroom','kitchen','rug','nook'];
  const mobile=['mat','kitchen','window','bedroom','studio','counter','rug'];
  const drink=['counter','window','rug','kitchen','studio'];
  function target(scene,draw=random){
    if(scene.curl)return spots.curl;
    if(scene.lying&&scene.spot==='sofa')return spots.longSofa;
    if(scene.spot==='mobile')return pick(mobile,draw);
    if(scene.spot==='wander')return pick(stroll,draw);
    return spots[scene.spot];
  }
  function phase(stage,age=0){
    // Keep the current gesture's clock when it winds down. A new local
    // clock here would jump back to the beginning of a stretch or bite.
    life.gestureStart=stage==='finish'?life.age:0;
    life.phase=stage;life.age=age;
  }
  function go(spot){
    life.spot=spot;
    const nodes=paths.plan(hero,spot);
    if(!nodes)throw Error('查不到通往 '+spot.name+' 的路线');
    route=nodes;lastStop=spot.name;
    // Only an accepted route is a departure. Do not infer new intentions
    // from every intermediate room boundary, cut or seat adjustment.
    const from=life.room,to=spot.name==='door'?'outside':life.scene.pose==='private'?'private':roomAt(spot);
    if(!life.preview&&from!==to){
      life.departure={from,to,line:Apt.departureLine(life,to,spot),at:life.seconds};
    }
    phase('walk');
  }
  function settle(immediate=false){
    const {scene}=life;
    if(scene.chore){
      housework.atStation();phase('handling');
      life.weight=1;
    }else if(!immediate&&life.spot.name==='bench'&&life.transfer?.travel){
      life.transfer.travel=false;
      phase('finish');
    }else if(!immediate&&life.spot.name==='island'&&scene.pose==='soda'){
      phase('finish');life.weight=1;
      continuity.leave();
    }else if(scene.pose==='out'){
      phase(immediate?'outside':'open');
      if(immediate){life.away=life.hidden=true;hero.z=5.67;outings?.departed(true)}
    }else if(scene.pose==='private'){
      phase('private',immediate?3:0);
      life.private=true;
    }else if(scene.pose==='coffee'&&life.spot.name==='machine'){
      phase(carrying?'replace':'brew');
    }else if(scene.pose==='soda'&&!carrying){
      phase('take');
    }else if(!immediate&&continuity?.pickup()){
      phase('collect');
    }else{
      const looking=scene.snapshot&&!life.preview&&Apt.alreadyPhotographed(active.at);
      phase('stay',looking?Apt.snapshotSettled:immediate?5:0);
      delay=1.65+random()*4;
    }
  }
  function startMoments(){
    const seed=Math.imul(active.at^salt,0x47b6137b);
    life.minute=time.time%1440;
    life.weather=time.weather;life.now=time.time;
    life.weatherReason=active.reason||'';
    life.atTableTogether=life.scene.id==='work'&&!!active.together;
    continuity?.start();
    outings?.start(active);
    const beat=Apt.closeUps[life.closeUp]||(!life.preview&&Apt.weatherBeat?.(life,seed));
    life.plan=Apt.planMoments(life.scene,seed,life.minute,beat);
    life.bakery=life.scene.pose==='meal'&&Apt.bakeryBreakfast?.(life,active.at);
    life.dish=life.bakery?'soup':life.scene.pose==='meal'?Apt.dishFor(active,salt):'';
    life.pantryDish=life.scene.spot==='fridge'?
      (Apt.dishes[active.variant]?active.variant:Apt.nextDish(active.at,salt,life)):'';
    life.mealAge=0;
    if(life.scene.screen==='film')Apt.startTV(life,active,salt);
    life.cheerEvery=6+((seed>>>10)%5);
    life.overAge=life.score=0;
    life.scoredAt=null;
  }
  const destinationSeed=event=>Apt.seed(Math.imul((event.at|0)^salt,1664525));
  function begin(event,immediate){
    const offer=!immediate&&housework?.offer(active,event);
    if(offer)event={...offer,visit:life.visit};
    housework?.reset();
    active=event;
    random=destinationSeed(event);
    const scene=life.scene=activities[event.id];
    startMoments();
    housework?.start(event,immediate);
    life.hotLevel=life.teaStart??1;
    const spot=life.spot=target(scene);
    carrying=false;life.carry=life.sip=life.weight=0;
    life.hidden=life.away=life.private=false;
    life.powered=false;life.remote=0;
    if(!immediate){continuity?.prepare();go(spot);return}
    walk.reset();orbit.yaw=0;
    Object.assign(hero,{x:spot.x,z:spot.z,yaw:spot.yaw});
    if(spot.seat)walk.takeSeat(spot.seat,scene.lying,true);
    lastStop=spot.name;
    settle(true);
    life.powered=scene.pose==='watch';
    life.weight=life.phase==='stay'||scene.chore?1:0;
    life.blackout=scene.id==='sleep'?1:0;
    life.entry=life.handle=0;life.fridge=scene.pose==='fridge'?1:0;
    life.doors.fill(0);
    life.room=where();
    updateScreen(0);
  }
  function jump(id='',closeUp='',variant=''){
    if(id&&!activities[id])return;
    calendar.release();
    life.cutId++;
    life.departure=null;
    life.closeUp=closeUp;
    life.preview=id;
    request=id?{id,variant,at:Math.floor(time.time)}:null;
    life.next=null;
    begin(choose(),true);
    if(closeUp){
      if(closeUp==='coffee'){
        // Enter at the second stop of the ordinary kitchen-to-window route.
        const spot=life.spot=spots.window;
        Object.assign(hero,{x:spot.x,z:spot.z,yaw:spot.yaw});
        carrying=true;life.carry=1;lastStop=spot.name;
        settle(true);life.room=where();
      }
      life.age=Apt.closeUps[closeUp].age;
      advance(0);
    }
    if(closeUp==='wake'){
      walk.takeSeat(life.spot.seat,false,true);
      life.weight=life.blackout=0;
      phase('wake');
    }
    if(closeUp==='goodnight'){
      walk.reset();
      const s=spots.master;
      Object.assign(hero,{x:s.x,z:s.z,yaw:-2.67});
      life.weight=life.blackout=0;
      phase('goodnight');
    }
  }
  function inspect(key,variant=''){
    const cut=Apt.closeUps[key];
    if(cut)jump(cut.scene,key,key==='film'?'plane':variant);
  }
  // A preview can loop indefinitely. Its exit point is the next daily
  // appointment, computed on demand even if a preview spanned midnight.
  function skipTarget(){
    const current=scheduled();
    return !life.preview&&active.at<current.at?current:life.next;
  }
  function skip(){
    const target=skipTarget();
    time.set(Math.max(time.time,target.at));
    jump();
  }
  function preview(id,approach=false,variant=''){
    if(!activities[id])return;
    jump(id,'',variant);
    const {scene,spot}=life;
    if(scene.chore&&approach)life.task.arrived=false;
    if(!approach&&scene.pose!=='out'&&scene.pose!=='private')return;
    // Start a short clip in the proper aisle. Let navigation and the real
    // sit / lie state machine perform the entire approach.
    let start=spots.mat;
    if(scene.room==='studio')start=scene.spot==='guest'?spots.nook:spots.studio;
    if(scene.room==='bed')start=spots.bedroom;
    if(scene.room==='kitchen')start=scene.spot==='fridge'?spots.kitchen:spots.mat;
    if(scene.spot==='mat'||spot===spots.mat)start=spots.rug;
    walk.reset();orbit.yaw=0;
    const hall=scene.room==='hall',wash=['wash','bath'].includes(id);
    const x=hall?(wash?-1.192:-.484):start.x,z=hall?.637:start.z;
    Object.assign(hero,{x,z,yaw:Math.atan2(spot.x-x,spot.z-z)});
    life.away=life.private=life.hidden=false;
    life.fridge=life.weight=life.blackout=life.carry=0;life.powered=false;
    continuity?.prepare();go(spot);life.room=where();updateScreen(0);
  }
  function resume(){life.preview='';life.closeUp='';request=null}
  function done(){
    const next=choose(),scene=activities[next.id],here=hero.seat?.place;
    const same=here&&['sofa','guest','desk'].includes(here.id)&&scene.spot===here.id;
    // Stay on the same cushion between two activities. A change of prop
    // can happen in place. A change of level goes through the seated pose.
    if(same){
      if(hero.action==='lying'&&!scene.lying){
        walk.recline();phase('upright');return;
      }
      if(here.curl&&!scene.curl&&hero.action==='seated'){
        walk.interact();phase('uncurl');return;
      }
      active=next;
      life.scene=scene;life.spot=target(scene);
      startMoments();
      continuity?.prepare();
      life.weight=life.carry=life.sip=0;
      life.powered=false;
      walk.shiftSeat(life.spot.seat);
      if(hero.action==='lying')settle();
      else phase('seat');
      return;
    }
    if(hero.action==='rise'){phase('rise');return}
    if(hero.action==='lying'||hero.action==='seated'){
      let exit;
      if(here?.id==='diningWN'){
        // Preview the same deterministic stop as begin(), including
        // washing up. Do not advance the calendar or take the dish yet.
        const event=housework?.offer(active,next)||next;
        exit=paths.diningExit(here,target(activities[event.id],destinationSeed(event)));
      }
      walk.interact(undefined,exit);phase('rise');
    }else begin(choose(),false);
  }
  function advance(dt){
    const {spot,scene}=life;
    const pose=scene.pose;
    life.weather=time.weather;life.now=time.time;
    continuity?.tick();
    life.age+=dt;life.seconds+=dt;
    const t=life.age;
    const wanted=choose();
    life.minute=time.time%1440;
    // The event before midnight is shared by two daily agendas. Compare
    // by scheduled time, not object identity, to avoid a spurious restart.
    const pending=wanted.at!==active.at||wanted.id!==active.id;
    let travel=0;
    orbit.yaw=0;
    if(life.phase==='walk'){
      // Traverse sight lines at walking speed, braking for the final step.
      while(route.length>1&&gap(hero,route[0])<.19&&paths.clear(hero,route[1],.306))route.shift();
      const p=route[0],d=gap(hero,p);
      if(route.length===1&&d<.025&&!hero.pivot&&!hero.bend){
        phase('arrive');
      }else{
        const speed=route.length>1?1:clamp(d*5.75,.173,1);
        travel=walk.move(dt,(p.x-hero.x)*speed/(d||1),(p.z-hero.z)*speed/(d||1),false);
      }
    }else if(life.phase==='arrive'){
      if(scene.id==='sleep'&&life.offerNight&&!life.preview&&!life.debug){
        if(walk.face(dt,-2.67))phase('goodnight');
      }else if(spot.seat){walk.takeSeat(spot.seat);phase('seat')}
      else if(walk.face(dt,spot.yaw))settle();
    }else if(life.phase==='goodnight'){
      walk.move(dt,0,0,false);
      if(t>4.26){walk.takeSeat(spot.seat);phase('seat')}
    }else if(life.phase==='seat'){
      travel=walk.move(dt,0,0,false);
      if(hero.action==='seated'&&pose==='watch'&&!life.powered)phase('remote');
      else if(hero.action==='seated'&&scene.lying)walk.recline();
      else if(hero.action===(scene.lying?'lying':'seated'))settle();
    }else if(life.phase==='handling'){
      walk.move(dt,0,0,false);
      const follow=housework.advance(t);
      if(follow===true){
        life.weight=0;
        if(life.preview){phase('placed')}
        else begin(choose(),false);
      }else if(follow){
        if(hero.seat){walk.interact();phase('standWithItem')}
        else go(follow);
      }
    }else if(life.phase==='standWithItem'){
      travel=walk.move(dt,0,0,false);
      if(hero.action==='seated')walk.interact();
      if(hero.action==='free')go(spots[life.task.to]);
    }else if(life.phase==='remote'){
      walk.move(dt,0,0,false);
      life.remote=ease(t/.85)*(1-ease((t-1.34)/.84));
      if(t>.96)life.powered=true;
      if(t>2.19){
        life.remote=0;
        if(scene.lying){walk.recline();phase('seat')}
        else settle();
      }
    }else if(life.phase==='collect'){
      walk.move(dt,0,0,false);
      life.weight=continuity.progress();
      if(t>=life.transfer.len){
        life.transfer=null;life.received=true;life.weight=1;
        phase('stay');
      }
    }else if(life.phase==='placed'){
      // The close-up can linger on the resting object or replay it without
      // picking it up again, advancing the agenda or writing to storage.
      walk.move(dt,0,0,false);
      if(!life.preview)done();
    }else if(life.phase==='stay'){
      travel=walk.move(dt,0,0,false);
      life.weight=life.received?1:ease(t/(pose==='work'?1.88:pose==='tea'?1.86:scene.pillow?.923:scene.prone?3.38:scene.side?(pose==='sleep'?2.88:2.48):scene.lying?1.64:pose==='fridge'?.78:1.23));
      if(pose==='soda'){
        const f=(t-.24)%17.7;
        life.sip=ease((f-2.31)/1.28)*(1-ease((f-5.95)/1.48));
      }
      // Keep the door open until the hand reaches the shelf. Let the
      // can come down from the lips before starting a walk.
      // Complete a bite before returning the spoon and leaving the table.
      const bite=pose==='meal'&&(t<10.18||Apt.mealCycle(t)>1.5&&Apt.mealCycle(t)<7.1);
      // Let go of the face or the page before folding the arms away.
      // Read the same deterministic plan even when no frame was rendered.
      const cue=pending?life.plan.read(t):null;
      const busy=scene.snapshot&&t<Apt.snapshotSettled||cue&&(['hair','yawn','rub','distance','look','shift'].includes(cue.name)||
        pose==='read'&&cue.clock%16.2>11.57&&cue.clock%16.2<15.12);
      const nibbling=pose==='snack'&&(t<10.55||Apt.snackTime(life).take>.001);
      const sipping=(pose==='coffee'||pose==='tea')&&(t<9.06||Apt.hotCup(life).sip>.001);
      const listening=pose==='work'&&t<5.35||pose==='listen'&&(t<4.46||Apt.headsetAt(life).adjust>0);
      const setDown=continuity&&(life.closeUp==='shelve'||life.closeUp==='setTea')&&t>11.45;
      if((pending||setDown)&&!life.ack&&!bite&&!busy&&!nibbling&&!sipping&&!listening&&(!scene.pillow||t>5.37)&&t>(pose==='fridge'?3.38:1.2)&&(pose!=='soda'||t>2.5&&life.sip<.012)){
        if(pose==='meal')life.mealAge=t;
        if(pose==='tea'||pose==='coffee')life.hotLevel=Apt.hotCup(life).fill;
        if(pose==='soda'&&carrying&&continuity){
          life.openCan=true;life.weight=life.sip=0;
          go(spots.island);
        }else{
          phase('finish');fromWeight=life.weight;
          if(['read','snack','tea'].includes(pose))continuity?.leave();
        }
      }else if(pose==='walk'&&t>delay){
        go(pick(stroll));
      }
    }else if(life.phase==='finish'){
      const end=life.transfer?.len??(pose==='work'?1.73:pose==='tea'?1.86:pose==='listen'?4.42:scene.pillow?Apt.hugDuration:scene.prone?3.07:scene.side?(pose==='sleep'?2.74:2.36):scene.lying?1.59:pose==='fridge'?3.94:['reach','sway','shoulder'].includes(pose)?1.88:pose==='meal'?1.58:1.27);
      life.weight=life.transfer?continuity.progress():fromWeight*(1-(scene.pillow?ease(1+(t-end)/.886):pose==='listen'?ease((t-3.16)/1.26):pose==='fridge'?ease((t-3.12)/.82):ease(t/end)));
      life.sip*=Math.exp(-dt*3.68*ease(t/.223));
      if(carrying&&pose==='soda')life.carry=life.weight;
      if(t>=end){
        continuity?.finish();
        life.powered=false;
        if(life.closeUp==='shelve'||life.closeUp==='setTea')phase('placed');
        else if(pose==='coffee')go(spots.machine);
        else done();
      }
    }else if(life.phase==='upright'||life.phase==='uncurl'){
      travel=walk.move(dt,0,0,false);
      if(hero.action==='seated'||life.phase==='uncurl'&&hero.seat.tuck<=.001)done();
    }else if(life.phase==='rise'){
      travel=walk.move(dt,0,0,false);
      if(hero.action==='seated'){
        if(scene.id==='sleep')phase('wake');
        else walk.interact();
      }
      if(hero.action==='free')begin(choose(),false);
    }else if(life.phase==='wake'){
      // Sit on the edge of the bed for a moment before walking away.
      walk.move(dt,0,0,false);
      if(t>5.7&&!life.preview){walk.interact();phase('rise')}
    }else if(life.phase==='brew'){
      life.weight=ease(t/1.14)*(1-ease((t-7.93)/.84));
      if(t>=6.77)life.carry=1;
      if(t>=8.81){
        carrying=true;life.weight=0;
        go(spots.window);
      }
    }else if(life.phase==='replace'){
      life.weight=ease(t/.54)*(1-ease((t-3.35)/.92));
      if(t>=2.32)life.carry=0;
      if(t>=4.28)begin(choose(),false);
    }else if(life.phase==='take'){
      life.weight=ease(t/.78)*(1-ease((t-6.09)/.82));
      life.carry=+(t>=3.31);
      if(t>6.93){
        carrying=true;life.weight=0;
        go(pick(drink));
      }
    }else if(life.phase==='private'){
      if(life.preview&&t>6.32)resume();
      if(pending&&t>1.26){
        life.private=false;life.hidden=false;
        begin(choose(),false);
      }
    }else if(life.phase==='open'){
      // Reach for the handle, push the door outward, then step across.
      life.handle=ease(t/.606)*(1-ease((t-.761)/.704));
      const progress=clamp((t-1.38)/1.85);
      const z=mix(spot.z,5.67,progress);
      travel=Math.abs(z-hero.z);hero.z=z;
      life.entry=ease((t-.573)/1.04)*(1-ease((t-2.886)/1.01));
      if(t>3.897){life.hidden=life.away=true;phase('outside');outings?.departed()}
    }else if(life.phase==='outside'){
      if(life.preview&&t>5.48)resume();
      if(pending){
        life.hidden=life.away=false;hero.yaw=PI;phase('return');
        if(continuity&&life.visit?.bag!==''){continuity.startBag();life.weight=1}
      }
    }else if(life.phase==='return'){
      const z=mix(5.67,spot.z,clamp((t-.66)/1.85));
      travel=Math.abs(z-hero.z);hero.z=z;
      life.entry=ease(t/.96)*(1-ease((t-2.29)/1.06));
      if(t>3.4){
        outings?.returned();
        if(life.transfer?.travel)go(spots.bench);
        else begin(choose(),false);
      }
    }
    // Let in the morning light while she sits up. A seated character
    // waiting on the edge of the bed is no longer asleep.
    const dark=life.scene.id==='sleep'&&(life.phase==='stay'||life.phase==='seat')&&(hero.seat?.down||0)>.78;
    life.blackout=clamp(life.blackout+dt*(dark?.269:-.315));
    // Open only after reaching the handle. Do not swing the leaf back
    // until the can, sleeves and loose ribbons are outside its sweep.
    if(life.phase==='take')life.fridge=ease((life.age-.81)/1.21)*(1-ease((life.age-4.81)/1.22));
    else if(life.scene.pose==='fridge'&&life.phase==='stay')life.fridge=ease((life.age-.81)/1.21);
    else if(life.scene.pose==='fridge'&&life.phase==='finish')life.fridge=1-ease((life.age-1.851)/1.21);
    else life.fridge=0;
    for(let i=0;i<room.doors.length;i++){
      const door=room.doors[i];
      // A lens in the hall never opens a door. During private time the
      // panels close completely even where the cubicle is very shallow.
      const d=gap(hero,door);
      const active=!life.private&&!life.away&&(
        i<2||life.doors[i]>.04&&d<.594||i===2&&['bath','wash'].includes(scene.id)||i===3&&scene.id==='bath'||i===4&&scene.id==='wc'||
        (i===2&&hero.x< -2.35&&hero.z>1.4)||(i===3&&hero.x< -4.1&&hero.z>2.38)||
        (i===4&&hero.x< -1.13&&hero.z>1.47&&hero.z<3.49)
      );
      const dest=active?ease((1.27-d)/.77):0;
      life.doors[i]+=clamp(dest-life.doors[i],-dt*1.43,dt*2.56);
    }
    if(life.private)life.hidden=life.doors.slice(2).every(k=>k<.01);
    life.room=where();
    updateScreen(dt);
    return travel;
  }
  function updateScreen(dt){
    const {scene}=life,{game}=hero;
    life.screen=scene.screen&&(life.weight>.26||life.powered)?scene.screen:'';
    if(life.screen==='film')Apt.airTV(life,dt);
    const playing=life.screen==='game'||scene.prop==='console'&&life.weight>.43;
    if(playing){
      if(!game.active){game.press();gameWait=0}
      if(game.score>life.score)life.scoredAt=life.seconds;
      life.score=game.score;
      life.overAge=game.over?life.overAge+dt:0;
      if(game.over){gameWait+=dt;if(gameWait>1.36){game.press();gameWait=0}}
      // Only press on approach. After landing, the same gate may still
      // be on screen behind the player.
      else if(!game.height&&game.gate>99&&Apt.jumpTime(game)>0)game.press();
    }else if(game.active)game.stop();
  }
  // Keep the same household's day intact across sessions. For an isolated
  // session with no stored seed, prefer a visible moment on arrival.
  for(let attempt=0;!startAtHome&&!Apt.homeStore&&attempt<6;attempt++){
    const event=scheduled();
    if(!['out','wc','wash'].includes(event.id))break;
    salt=Math.imul(salt+1,0x9e3779b1);calendar=Apt.calendar(time,salt,life);
  }
  jump();
  return {life,advance,jump,skipTarget,skip,preview,inspect,resume,where,scheduled,spots,paths,focus,
    setTracePreview:value=>{continuity?.setTracePreview(value);outings?.mode(value)}};
};
