'use strict';
// Her phone only sees the simulated sky and district. The keepsake is a
// lighting recipe, never a screen grab, camera input or a saved bitmap.
(()=>{
  const {clamp,mix,sin,PI}=Apt;
  const smooth=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
  const wave=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  const shutter=6.86;
  // At this point the phone is put away and the ordinary window pose has
  // finished blending in. Reopening the same visit can start here.
  Apt.snapshotSettled=18.05;
  Apt.registerActivity('photo','拍下窗外的景色','living','panorama','view','phone','',{snapshot:true});
  Apt.planSnapshot=(list,time,salt)=>{
    // Reuse an already free part of the day. Leave walks, errands, meal
    // preparations and most window visits untouched, with at most one
    // exposure per simulated date.
    let priority=0,choice=-1;
    for(const [i,e] of list.entries()){
      const room=['window','floor','sillView'].includes(e.id);
      const minutes=list[i+1]?.at-e.at;
      if(!(minutes>=15)||e.at%1440<507||e.at%1440>1250)continue;
      if(!room&&(!['text','stroll','sofaPhone','sillPhone'].includes(e.id)||minutes<49))continue;
      const r=Apt.seed(Math.imul(salt^e.at,0x3ed512d1));
      const w=time.weatherAt(e.at+6);
      const chance=w.snow>.035?.89:e.reason==='sunset'?.78:
        w.rain>.05?.21:w.mist>.45?.18:w.cloud<.4?.22:.063;
      if(r()>(room?chance:chance*.52))continue;
      const weight=chance+.16*r();
      if(weight>priority){priority=weight;choice=i}
    }
    if(choice<0)return list;
    const event=list[choice],next=list[choice+1];
    const result=list.slice();
    result[choice]={...event,id:'photo'};
    if(next.at-event.at>42&&event.id!=='window'){
      const rest=event.at+17;
      result.splice(choice+1,0,{...event,at:rest});
    }
    return result;
  };

  // Both wrists, the viewfinder and the shutter follow the same clock.
  // Raise, compose, focus, release, review and lower. Once the phone is
  // put away the rest of the appointment is spent looking out the window.
  Apt.snapshotPose=(life,age)=>{
    if(!life.scene.snapshot||age>=16.8)return;
    const raise=wave(age,1.04,3.64,8.18,10.06);
    const shift=wave(age,3.45,4.71,6.03,6.82);
    const still=wave(age,5.72,6.39,7.15,7.98);
    const inspect=wave(age,8.37,10.05,13.95,15.19);
    const press=wave(age,6.68,6.851,6.924,7.16);
    const settle=wave(age,4.38,5.01,7.32,7.91);
    const breath=sin(age*1.66)*(1-still*.87);
    const tilt=.012*breath-.055*shift;
    const raiseHead=wave(age,.78,3.24,8.03,9.63);
    const lower=smooth(age,14.35,16.02);
    return {amount:1-lower,
      point:[-.028+.034*raise-.021*shift,.311+.225*raise+.029*inspect+.004*breath,.339+.051*raise+.024*inspect],
      rotation:[-.081+.119*raise-.039*shift,.247-.282*raise+.037*shift,tilt+.031*inspect],
      yaw:-.075+.096*raiseHead-.037*shift,
      nod:mix(.552-.474*raiseHead-.09*inspect,-.03,smooth(age,13.43,15.72)),
      input:{kind:'phone',thumbs:[[.017,-.018+.003*shift,-.014],
        [-.019+.008*settle,-.024-.013*settle,-.014+.006*press]]}
    };
  };
  Apt.snapshotMoment=(life,m,age)=>{
    const review=wave(age,9.53,10.97,13.22,15.7);
    const compose=wave(age,1.2,3.6,7.75,9.67);
    m.tilt+=.059*review-.022*compose;
    m.lids+=.126*compose+.06*review;
    m.eyeX+=.012*wave(age,3.14,3.83,4.19,5.25);
    m.eyeY+=.009*compose+.016*review;
    m.smile+=.35*review+.18*wave(age,6.83,7.66,8.6,9.38);
    m.turn+=.043*compose;
  };

  const fields=['cloud','rain','snow','mist','wind'];
  const exposure=time=>{
    const view=time.previewSky||time;
    const shot={at:Math.round(view.time*10)/10,offset:time.offset,
      sky:fields.map(k=>Math.round(view.weather[k]*1000)/1000)};
    const e=view.events;
    if(e&&(e.fireworks>.003||e.bow>.003))
      shot.event=[+e.bow.toFixed(3),+e.fireworks.toFixed(3),e.seed,+time.seconds.toFixed(3)];
    return shot;
  };
  const valid=v=>Number.isFinite(v?.at)&&Math.abs(v.at)<1e8&&Number.isInteger(v.offset)&&
    Math.abs(v.offset)<=900&&Array.isArray(v.sky)&&v.sky.length===fields.length&&
    v.sky.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
  Apt.validSnapshot=valid;
  Apt.alreadyPhotographed=at=>{
    const photo=Apt.homeStore?.section('memories')?.photo;
    return valid(photo)&&Math.floor(photo.at/1440)===Math.floor(at/1440);
  };
  const weather=shot=>Object.fromEntries(fields.map((k,i)=>[k,shot.sky[i]]));
  Apt.snapshotLight=shot=>{
    const clock=Apt.clock(),{at,offset}=shot;
    const w=weather(shot),astro=Apt.ephemeris(at-offset,offset);
    const date=new Date(at*60000),seconds=at%37;
    const winter=Apt.setHomeLight(clock,at,astro,w,date);
    clock.environment={astro,weather:w,seconds,windTravel:seconds*w.wind,winter};
    if(Array.isArray(shot.event)&&shot.event.length===4&&shot.event.every(Number.isFinite)){
      const [bow,fireworks,seed,t]=shot.event;
      if(t>=0&&t<1e9){
        clock.environment.seconds=t;
        clock.environment.windTravel=w.wind*t;
        clock.environment.events={bow:clamp(bow),fireworks:clamp(fireworks),seed:seed&1023};
      }
    }
    return clock;
  };
  Apt.snapshotCamera=shot=>{
    const [x,z]=Apt.cityPosition(0,0);
    // The accelerated clock can advance several minutes between composing
    // and releasing. Keep the framing, but expose at the actual shutter time.
    const r=Apt.seed((Number.isSafeInteger(shot.frame)?shot.frame:Math.floor(shot.at))^0x1578);
    return Apt.fixedView({eye:[1.506,1.377,-4.459],
      aim:[x+(r()-.5)*144,43+(r()-.5)*26,z],fov:22+r()*5,frame:5/6},5/6);
  };
  Apt.homeSnapshots=(hero,time)=>{
    const {life}=hero;
    const store=Apt.homeStore,record=store?.section('memories')||{};
    let latest=valid(record.photo)?record.photo:null,trial,preview;
    let plan,released=false,detached=false,seen;
    const album=life.album={print:latest,finder:null,dim:0,focus:0,zoom:0};
    function update(debug){
      const {scene,age,phase}=life;
      if(!debug){trial=null;preview=null}
      if(plan!==life.plan){
        plan=life.plan;
        released=false;detached=false;seen=null;
      }
      if(debug||life.preview||life.closeUp)detached=true;
      const active=scene.snapshot&&phase==='stay'&&age<16.2;
      if(active){
        seen??=exposure(time);
        if(!released&&age>=shutter){
          seen={...exposure(time),frame:Math.floor(seen.at)};
          if(detached){if(debug)trial=seen}
          else{record.photo=latest=seen;store?.changed()}
          released=true;
        }
      }
      if(life.closeUp==='print'&&!latest&&!trial)preview??=exposure(time);
      album.print=(debug&&trial)||latest||(life.closeUp==='print'&&preview)||null;
      album.finder=active?seen:null;
      album.dim=active?wave(age,6.862,6.921,6.994,7.215):0;
      album.focus=active?wave(age,4.38,4.89,5.58,6.22):0;
      album.zoom=active?wave(age,8.99,10.87,12.45,13.14):0;
      album.review=active?smooth(age,7.1,7.45):0;
    }
    function status(){
      if(!latest)return '';
      const d=new Date(latest.at*60000);
      const hhmm=d.toISOString().slice(11,16);
      return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日　'+hhmm+' · '+Apt.skyDescription(weather(latest));
    }
    return {update,status};
  };
})();
