'use strict';
// The hall and living area share an opening. Bedroom and studio sound
// escapes through the sliding panels. Pan toward the last doorway when
// listening from the other side, rather than straight through the wall.
Apt.soundPath=(cam,source,room,life)=>{
  const {eye,view}=cam;
  const zone=([x,y,z])=>x>=.25?-1:z<-.07?(x<-2.47?0:1):
    x< -2.41&&z>1.4?2:x< -1.13&&z>1.5&&z<3.47?4:-1;
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const from=zone(source),to=zone(eye);
  let pos=source,distance=0,through=1,cutoff=8800;
  function throughDoor(id){
    const {x,z}=room.doors[id],opening=life.doors[id];
    const point=[x,1.34,z];
    distance+=gap(pos,point);
    through*=.37+.5*opening;
    cutoff*=.187+.514*opening;
    pos=point;
  }
  if(from!==to){
    if(from>=0)throughDoor(from);
    if(to>=0)throughDoor(to);
  }
  distance+=gap(pos,eye);
  const dx=pos[0]-eye[0],dz=pos[2]-eye[2];
  const side=(dx*view[0]+dz*view[8])/Math.hypot(dx,dz,.8);
  return {gain:through/Math.hypot(1,distance*.344),
    hz:Math.max(720,cutoff/(1+distance*.065)),pan:.62*side};
};

Apt.soundPreferences=(p={})=>({
  enabled:p?.enabled!==false,
  volume:Number.isFinite(p?.volume)?Apt.clamp(Math.round(p.volume),0,100):24,
  ambience:p?.ambience!==false,actions:p?.actions!==false,voice:p?.voice===true
});

// Decoding, routing and cue selection are separate. Offline checks can feed
// exactly the same scene frames and time stamps as the live renderer.
Apt.homeMix=(ctx,bank,buffer,room,random=Math.random)=>{
  const {clamp}=Apt,active=new Set(),beds={},groups={};
  const cues=Apt.homeCues(random);
  const master=ctx.createGain(),ceiling=ctx.createWaveShaper();
  master.gain.value=0;
  // A soft ceiling before the volume control catches overlapping peaks.
  // No automatic make-up gain, so long, quiet passages stay quiet.
  ceiling.curve=Float32Array.from({length:4097},(_,i)=>.107*Math.tanh((i/2048-1)/.107));
  ceiling.connect(master).connect(ctx.destination);
  for(const name of ['ambience','actions','voice']){
    const bus=groups[name]=ctx.createGain();
    bus.gain.value=0;bus.connect(ceiling);
  }
  let prefs,previousCut=-1,lastSpace=-1,fadeIn=true;
  const target=(param,value,t,tau)=>param.setTargetAtTime(value,t,tau);
  const smooth=(param,value,t,tau,instant)=>{
    if(instant)param.setValueAtTime(value,t);
    else target(param,value,t,tau);
  };
  function make(name,group,rate,loop,t){
    const src=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner();
    const filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.Q.value=-2;
    src.buffer=buffer;
    const [begin,count]=bank.index[name],start=begin/bank.rate,span=count/bank.rate;
    level.gain.value=0;
    src.connect(filter).connect(pan).connect(level).connect(groups[group]);
    src.playbackRate.value=rate;
    const node={name,group,src,level,pan,filter};
    if(loop){
      // The encoded bank has matching handles on either side of each loop.
      src.loop=true;src.loopStart=start;src.loopEnd=start+span;
      src.start(t,start+random()*span*.97);
    }else{
      node.until=t+span/rate;
      active.add(node);
      src.onended=()=>{
        active.delete(node);
        for(const n of [src,level,pan,filter])n.disconnect();
      };
      src.start(t,start,span);
    }
    return node;
  }
  function route(node,path,t,immediate=false){
    const {level,pan,filter,volume,group}=node;
    const bed=group==='ambience';
    smooth(level.gain,volume*path.gain,t,bed?.68:.091,immediate);
    smooth(pan.pan,path.pan,t,.124,immediate);
    smooth(filter.frequency,path.hz,t,.179,immediate);
  }
  function release(t,group){
    for(const node of active)if(!group||group===node.group){
      target(node.level.gain,0,t,.016);
      node.src.stop(t+.092);
      active.delete(node);
    }
  }
  function configure(options,visible=true,t=ctx.currentTime){
    prefs=options;
    const enabled=visible&&options.enabled&&options.volume>0;
    for(const [name,bus] of Object.entries(groups)){
      target(bus.gain,+options[name],t,.049);
      if(!options[name])release(t,name);
    }
    if(!enabled)release(t);
    const volume=options.volume/100;
    target(master.gain,enabled?volume*(1.26+.63*volume):0,t,enabled?(fadeIn?.55:.078):.021);
    fadeIn=!enabled;
  }
  const init=ctx.currentTime;
  for(const [name,speed] of Object.entries({air:1,city:.94,motor:1,wind:.76,drizzle:.97,rain:.91})){
    const node=beds[name]=make(name,'ambience',speed,true,init);
    node.volume=1;
  }
  function update(dt,hero,weather,cam,t=ctx.currentTime){
    const life=hero.life,eye=cam.eye;
    for(const node of active)if(node.until<=t)active.delete(node);
    const cut=life.cutId!==previousCut;
    if(cut){release(t);previousCut=life.cutId}
    const space=point=>Apt.soundPath(cam,point,room,life);
    // Continuous sources change much more slowly than a footfall. Limit
    // audio parameter traffic even on high refresh rate monitors.
    if(lastSpace<0||cut||t-lastSpace>=.061){
      const first=lastSpace<0;
      lastSpace=t;
      const bedroom=eye[0]<-2.47&&eye[2]<-.07;
      const night=1-.18*life.blackout;
      const glass=space([eye[0]<.25?(eye[0]<-2.47?-4.15:-1.14):2.81,1.29,-4.65]);
      const pane=(.44+.56*glass.gain)*(bedroom?1-life.blackout*.46:1);
      const wind=clamp(weather.wind),rain=clamp(weather.rain),snow=clamp(weather.snow);
      const hush=night*(1-.34*snow),s=life.seconds;
      const set=(n,gain,hz,pan)=>route(beds[n],{gain,hz,pan},t,first);
      set('air',.028*hush,1900,-.046);
      set('city',.046*pane*hush*(.94+.06*Math.sin(s*.064)),1260,glass.pan*.46);
      set('wind',(.005+.037*wind*wind)*pane*hush,860+317*wind,glass.pan*.67);
      set('drizzle',.073*Math.sqrt(rain)*pane*night,2860+rain*2540,glass.pan*.73+.14);
      set('rain',.098*rain*pane*night,1290+rain*1950,glass.pan*.56-.15);
      const motor=space(Apt.coldCan);
      const pump=clamp(.5+2.64*Math.sin(s*.034));
      set('motor',(.012+.032*pump+.009*life.fridge)*motor.gain,700,motor.pan*.82);
      for(const node of active)if(node.point)route(node,space(node.point),t);
    }
    cues(dt,hero,weather,(name,volume,point,group,rate)=>{
      if(!prefs?.[group]||!prefs.enabled||!prefs.volume||active.size>=6)return;
      const node=make(name,group,rate,false,t);
      node.point=point;node.volume=volume;
      route(node,point?space(point):{gain:1,hz:620,pan:.14},t,true);
    });
  }
  return {configure,update};
};
