'use strict';
// Companion mode owns its civil clock. All arithmetic uses fractional minutes
// since a civil 1970-01-01 so the host's DST cannot change a simulated day.
(()=>{
  const {PI,cos,sin,clamp,mix,seed}=Apt;
  const rad=PI/180,deg=1/rad;
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const wrap=(x,p)=>((x%p)+p)%p;
  const latitude=35.659*rad,longitude=139.765;
  const bearing=Apt.observer.bearing*rad;
  Apt.moonNames=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'];
  const C=a=>cos(rad*a),S=a=>sin(rad*a);

  // Low-precision Sun and Moon orbits, with the dominant lunar perturbations.
  // Paul Schlyter, https://stjarnhimlen.se/comp/ppcomp.html
  // The geocentric elongation controls the phase. Parallax is applied only
  // when placing the disk in the actual sky seen from the apartment.
  Apt.ephemeris=(utc,civilOffset=540)=>{
    const day=utc/1440-10956; // 1999-12-31 00:00 UT
    const eps=23.4393-3.563e-7*day;
    const ms=356.047+.9856002585*day,ws=282.9404+4.70935e-5*day;
    const ls=ms+ws,es=.016709-1.151e-9*day;
    const sunLon=ls+deg*((2*es-es**3/4)*S(ms)+1.25*es*es*S(2*ms));
    // In offline mode let the apartment keep local wall hours. Shift the
    // observer's meridian, not the orbit epoch, so moon phase stays correct.
    const sidereal=ls+180+wrap(utc,1440)/4+longitude+(civilOffset-540)/4;
    const node=125.1228-.0529538083*day,inc=5.1454;
    const wm=318.0634+.1643573223*day,mm=115.3654+13.0649929509*day;
    const e=.0549,lm=node+wm+mm,D=lm-ls,F=lm-node;
    let E=wrap(mm,360)*rad;
    const M=E;
    for(let n=0;n<3;n++)E-=(E-e*sin(E)-M)/(1-e*cos(E));
    const v=Math.atan2(Math.sqrt(1-e*e)*sin(E),cos(E)-e)*deg;
    const u=v+wm;
    const lon=node+deg*Math.atan2(S(u)*C(inc),C(u))
      -1.274*S(mm-2*D)+.658*S(2*D)-.186*S(ms)-.059*S(2*mm-2*D)
      -.057*S(mm-2*D+ms)+.053*S(mm+2*D)+.046*S(2*D-ms)+.041*S(mm-ms)
      -.035*S(D)-.031*S(mm+ms)-.015*S(2*F-2*D)+.011*S(mm-4*D);
    const lat=deg*Math.asin(S(u)*S(inc))-.173*S(F-2*D)-.055*S(mm-F-2*D)
      -.046*S(mm+F-2*D)+.033*S(F+2*D)+.017*S(2*mm+F);
    const distance=60.2666*(1-e*cos(E))-.58*C(mm-2*D)-.46*C(2*D);
    function sky(l,b,parallax){
      const x=C(l)*C(b),y=S(l)*C(b)*C(eps)-S(b)*S(eps);
      const z=S(l)*C(b)*S(eps)+S(b)*C(eps);
      const east=-x*S(sidereal)+y*C(sidereal);
      const h=x*C(sidereal)+y*S(sidereal);
      const north=z*cos(latitude)-h*sin(latitude);
      const up=h*cos(latitude)+z*sin(latitude)-parallax;
      return Apt.unit([east*cos(bearing)-north*sin(bearing),up,-east*sin(bearing)-north*cos(bearing)]);
    }
    const phase=wrap(lon-sunLon,360)/360;
    const lit=(1-C(lon-sunLon)*C(lat))*.5;
    const sun=sky(sunLon,0,0);
    return {sun,moon:sky(lon,lat,1/distance),moonlight:sun,eclipticPole:sky(0,90,0),phase,lit,
      name:Apt.moonNames[Math.round(phase*8)%8]};
  };

  // Tokyo station 47662, JMA 1991–2020 monthly climate normals.
  // Days with precipitation >=1mm, >=10mm, snow (including traces), mean
  // cloud amount in tenths and mean temperature. No network needed.
  const rainy=[4.5,5.2,9.2,9.5,10.1,11.6,10.5,7.9,11,10.5,7.4,5.2];
  const heavy=[1.9,2,4,4,4.4,5.4,4.2,3.8,5.6,5.3,2.6,1.8];
  const snowy=[2.8,3.5,1.4,.1,0,0,0,0,0,0,0,.6];
  const cloud=[4.3,5.4,6.2,6.7,7.4,8.5,8,7.4,7.8,7.1,5.9,4.7];
  const mean=[5.4,6.1,9.4,14.3,18.8,21.9,25.7,26.9,23.3,18,12.5,7.7];
  const fields=['cloud','rain','snow','mist','wind','temp'];
  const blend=(a,b,t)=>Object.fromEntries(fields.map(k=>[k,mix(a[k],b[k],t)]));
  function dayPlan(day,salt){
    const date=new Date(day*86400000),m=date.getUTCMonth();
    const days=new Date(Date.UTC(date.getUTCFullYear(),m+1,0)).getUTCDate();
    const rand=seed(Math.imul(day^salt,0x9e3779b1));
    const wet=rand()<rainy[m]/days,strong=wet&&rand()<heavy[m]/rainy[m];
    const snow=rand()<snowy[m]/days;
    const base=clamp(cloud[m]*.1+(rand()-.52)*.84-(wet?0:.08),.02,.96);
    const temp=mean[m]+(rand()-.5)*7;
    const haze=.036+rand()**4*.3+Math.max(0,(temp-20)*.006);
    const wind=.12+rand()*.48+(strong?.22:0);
    // Each day has its own fronts. An occasional light flurry can occur
    // without 1 mm of melted precipitation. Storms are not day-long.
    const at=90+rand()*1260,len=(strong?195:76)+rand()*(strong?225:158);
    const peak=strong?.69+.31*rand():.19+.35*rand();
    const drift=rand()*6.28;
    return minute=>{
      const v=minute/1440;
      const wave=.19*sin(12*v+drift)+.079*sin(25*v+2*drift);
      const front=wet||snow?ease(1.28-Math.abs(minute-at)/len*1.28):0;
      const amount=front*peak*(.9+.1*sin(64*v+drift));
      const air=temp+3.1*cos((v-.59)*2*PI);
      const white=snow?ease(front*2)*(wet?.86:1):0;
      return {temp:mix(air,1.25,white),cloud:mix(clamp(base+wave),.99,ease(front*2.4)),
        rain:wet?amount*(1-white):0,snow:amount*white*(wet?1:.56),mist:haze+front*.15,wind:wind+.072*wave};
    };
  }
  const overrides={
    sun:[.09,0,0,.04,.22],cloud:[.91,0,0,.17,.41],mist:[.77,0,0,.87,.14],
    lightRain:[.86,.18,0,.135,.18],rain:[.93,.56,0,.21,.39],heavyRain:[1,.96,0,.36,.72],
    lightSnow:[.83,0,.18,.136,.12],snow:[.92,0,.57,.22,.25],heavySnow:[.99,0,.96,.36,.47]
  };
  function summary(w){
    const amount=Math.max(w.rain,w.snow);
    if(amount>.028)return (amount<.30?'小':amount<.66?'中':'大')+(w.snow>w.rain?'雪':'雨');
    return w.mist>.61?'雾':w.cloud>.78?'阴天':w.cloud>.36?'多云':'晴天';
  }
  const forecast='https://api.open-meteo.com/v1/forecast?latitude=35.6586&longitude=139.7514'+
    '&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,precipitation&timeformat=unixtime&timezone=Asia%2FTokyo&forecast_days=1';
  const amedas='https://www.jma.go.jp/bosai/amedas/data/';
  async function obtain(url,signal){
    const r=await fetch(url,{signal,cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'});
    if(!r.ok)throw Error('Weather '+r.status);
    return r;
  }
  async function current(signal){
    const {current:c}=await (await obtain(forecast,signal)).json();
    if(!c||![c.time,c.weather_code,c.temperature_2m,c.wind_speed_10m,c.precipitation,c.cloud_cover].every(Number.isFinite))throw Error('Weather data');
    const code=c.weather_code;
    const snow=(code>=71&&code<=77)||code===85||code===86;
    const wet=(code>=50&&code<70)||code>=80||snow||c.precipitation>0;
    const amount=wet?clamp(Math.max(code>=95?.72:.13,.14+.36*Math.sqrt(c.precipitation))):0;
    return {source:'Open-Meteo',stamp:c.time/60,weather:{cloud:clamp(c.cloud_cover*.01),rain:snow?0:amount,
      snow:snow?amount:0,mist:code===45||code===48?.81:wet?.22:.07,wind:clamp(c.wind_speed_10m/45),temp:c.temperature_2m}};
  }
  async function observation(signal){
    const latest=(await (await obtain(amedas+'latest_time.txt',signal)).text()).trim();
    const stamp=Date.parse(latest)/60000;
    if(!Number.isFinite(stamp))throw Error('Station time');
    const id=latest.replace(/\D/g,'').slice(0,14);
    const data=await (await obtain(amedas+'map/'+id+'.json',signal)).json();
    const tokyo=data['44132'];
    const read=k=>tokyo[k]?.[1]===0?tokyo[k][0]:null;
    const temp=read('temp'),rain=read('precipitation10m'),sun=read('sun10m');
    if(!Number.isFinite(temp)||!Number.isFinite(rain))throw Error('Tokyo observation');
    const wet=clamp(Math.sqrt(rain)*.5);
    const daylight=Apt.ephemeris(stamp).sun[1]>.14;
    const cover=wet?.95:daylight&&sun!=null?.85-.07*sun:clamp(((read('humidity')??65)-29)/68,.15,.9);
    return {source:'AMeDAS',stamp,weather:{temp,cloud:cover,wind:clamp((read('wind')??3)/11),
      rain:temp>1.6?wet:0,snow:temp<=1.6?wet:0,mist:wet?.23:.085}};
  }
  // Fetch at startup only. Use the model for cloud cover and weather type,
  // measured precipitation for a shower at the station, either as fallback.
  Apt.tokyoNow=async (timeout=4600)=>{
    if(globalThis.navigator?.onLine===false)return null;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);
    try{
      const [model,obs]=await Promise.all([current(abort.signal).catch(()=>null),observation(abort.signal).catch(()=>null)]);
      const result=model||obs;
      if(!result)return null;
      if(obs&&model&&Math.abs(obs.stamp-model.stamp)<40){
        const w=model.weather,t=obs.weather;
        result.source='Open-Meteo · AMeDAS';
        w.temp=t.temp;w.wind=t.wind;
        if(t.rain+t.snow>0&&w.rain+w.snow===0){
          w.rain=t.rain;w.snow=t.snow;w.cloud=Math.max(w.cloud,.84);
        }
      }
      return result;
    }finally{clearTimeout(timer)}
  };

  Apt.skyDescription=summary;
  // The framed keepsake and the live sky share the same solar calculation.
  Apt.setHomeLight=(clock,t,astro,w,d)=>{
    const {sun,sky}=clock;
    clock.minutes=wrap(t,1440);
    for(let i=0;i<3;i++)sun[i]=astro.sun[i];
    const up=sun[1],cloud=w.cloud,rain=w.rain+w.snow;
    sky[0]=ease((up+.012)/.115)*(1-.85*cloud*cloud)*(1-.48*rain);
    sky[1]=ease((up-.135)/.33);
    sky[2]=1-ease((up+.183)/.214);
    sky[3]=1-ease((up+.009)/(.25+.13*cloud))*(1-.49*rain-.19*cloud*cloud);
    clock.tower=clock.minutes<720?0:(1-ease((up+.028)/.04))*ease(1440-clock.minutes);
    const md=(d.getUTCMonth()+1)*100+d.getUTCDate();
    return md<707||md>=1001;
  };
  Apt.homeTime=(clock,snapshot,now=new Date(),salt=Math.floor(Math.random()*4294967296))=>{
    const offset=snapshot?540:-now.getTimezoneOffset();
    const instant=now.getTime()/60000;
    const start=(snapshot&&Math.abs(instant-snapshot.stamp)>45?snapshot.stamp:instant)+offset;
    const plans=new Map();
    const localPlan=day=>{
      if(!plans.has(day)){
        if(plans.size>5)plans.clear();
        plans.set(day,dayPlan(day,salt));
      }
      return plans.get(day);
    };
    function weatherAt(time){
      const day=Math.floor(time/1440),min=wrap(time,1440);
      let w=localPlan(day)(min);
      // Blend fronts across civil midnight and from the startup observation.
      if(min<60)w=blend(localPlan(day-1)(1440+min),w,ease(min/60));
      if(snapshot)w=blend(snapshot.weather,w,ease((Math.abs(time-start)-45)/170));
      const preset=overrides[state.mode];
      if(preset)[w.cloud,w.rain,w.snow,w.mist,w.wind]=preset;
      w.name=summary(w);
      return w;
    }
    const calendar=Apt.windowCalendar?.(weatherAt,salt,offset);
    const state={time:start,start,offset,source:snapshot?.source||'',mode:'auto',duration:60,
      spectacle:'auto',previewSky:null,events:null,
      setSpectacle(id){
        if(!calendar||!['auto','rainbow','fireworks'].includes(id))return;
        state.spectacle=id;
        state.previewSky=calendar.sample(id,state);
        set(state.time);
      },
      paused:false,phaseOverride:null,weather:null,astro:null,date:null,seconds:0,windTravel:0,
      setDuration(n){if([60,120,240].includes(n))state.duration=n},
      setWeather(mode){if(mode==='auto'||Object.hasOwn(overrides,mode)){state.mode=mode;set(state.time)}},
      setMoon(index){
        if(index!==null&&(!Number.isInteger(index)||index<0||index>=8))return;
        state.phaseOverride=index;
        set(state.time);
      },
      set,weatherAt,
      advance(dt,speed){
        // Keep particle positions continuous across seeks, changes of wind and
        // long frames. The civil clock may be paused while the air still moves.
        const step=clamp(dt,0,.09);
        state.seconds+=step;
        state.windTravel+=step*state.weather.wind;
        if(!state.paused&&dt>0)set(state.time+dt*(speed===undefined?24/state.duration:speed/60));
      }
    };
    function set(t){
      if(!Number.isFinite(t))return;
      state.time=t;
      const w=state.weather=weatherAt(t);
      const astro=state.astro=Apt.ephemeris(t-offset,offset);
      if(state.phaseOverride!==null){
        // Place the preview disk between the mullions even when the real Moon is below the horizon.
        astro.phase=state.phaseOverride/8;
        astro.lit=(1-cos(2*PI*astro.phase))*.5;
        astro.name=Apt.moonNames[state.phaseOverride];
        astro.moon=Apt.unit([-.153,.105,-1]);
        // The pinned preview lies in a plane locally parallel to the ecliptic.
        // Rotate the light along its tangent so both elongation and tilt survive.
        const tangent=Apt.unit(Apt.cross(astro.moon,astro.eclipticPole));
        const angle=astro.phase*2*PI;
        astro.moonlight=Apt.add(Apt.mul(astro.moon,cos(angle)),Apt.mul(tangent,sin(angle)));
      }
      const d=state.date=new Date(t*60000);
      if(calendar)state.events=calendar.main(state);
      const preview=state.previewSky;
      if(preview)preview.winter=Apt.setHomeLight(clock,preview.time,preview.astro,preview.weather,preview.date);
      else state.winter=Apt.setHomeLight(clock,t,astro,w,d);
    }
    set(start);
    return state;
  };
})();
