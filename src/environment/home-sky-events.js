'use strict';
// A handful of quiet nights in the simulated calendar, and sunlight in
// receding showers. Preview lighting is separate from the household clock.
(()=>{
  const {clamp}=Apt;
  const fall=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(x,a,b)=>fall((x-a)/(b-a));
  Apt.windowCalendar=(weatherAt,salt,offset)=>{
    let day,opening,span,frame=-Infinity,fromRain=0,toRain=0;
    function recentRain(at){
      let moisture=0;
      for(const [ago,k] of [[11,1],[27,.948],[52,.76],[77,.41]])
        moisture=Math.max(moisture,k*weatherAt(at-ago).rain);
      return moisture;
    }
    const main=({time,date,astro,weather,mode})=>{
      const d=Math.floor(time/1440),minute=time-d*1440;
      if(d!==day){
        day=d;
        const m=date.getUTCMonth()+1,dt=date.getUTCDate(),dow=date.getUTCDay();
        const r=Apt.seed(Math.imul(d^salt,0x39d7afad));
        const weekend=(dow===6||dow===5&&r()<.34);
        const midsummer=(m===7||m===8)&&(weekend||dt===7&&m===7);
        const special=m===1&&dt===1||m===10&&dow===6&&dt<8||m===12&&dt===24;
        opening=midsummer?1164+Math.floor(r()*31):special?m===1?0:1148:-1;
        span=midsummer?32+Math.floor(16*r()):m===1?12:21;
      }
      const {cloud,rain,snow,mist,wind}=weather;
      const e=minute-opening;
      const fireworks=opening<0?0:ramp(e,0,1.6)*(1-ramp(e,span-2.5,span))*
        (1-ramp(rain+snow,.006,.096))*(1-ramp(mist,.23,.47))*(1-ramp(wind,.59,.87))*ramp(-astro.sun[1],.035,.126);
      const sun=astro.sun;
      let bow=0;
      if(mode==='auto'&&sun[1]>.037&&sun[1]<.61&&snow<.007&&cloud<.884&&rain<.122&&mist<.48){
        // Sampling a moving shower once per minute keeps the render loop
        // independent of the number of minutes since the last downpour.
        const minute=Math.floor(time);
        if(frame!==minute){
          fromRain=frame===minute-1?toRain:recentRain(minute);
          toRain=recentRain(minute+1);
          frame=minute;
        }
        const moisture=fromRain+(toRain-fromRain)*(time-minute);
        const opening=ramp(sun[1],.037,.138)*(1-ramp(sun[1],.473,.61));
        bow=ramp(moisture,.023,.139)*opening*(1-ramp(cloud,.47,.884))*
          (1-ramp(rain,.035,.122))*(1-ramp(mist,.24,.48));
      }
      return {fireworks,bow,seed:(day^salt)&1023};
    };
    function sample(id,env){
      const bow=id==='rainbow',fire=id==='fireworks';
      if(!bow&&!fire)return null;
      // A June morning with the sun behind the viewer, or a summer
      // evening. Civil date, agenda, weather source and duration stay put.
      const time=Date.UTC(2027,bow?5:7,bow?11:14)/60000+(bow?403:1206);
      const date=new Date(time*60000),astro=Apt.ephemeris(time-offset,offset);
      const weather={cloud:bow?.472:.158,rain:bow?.012:0,snow:0,mist:bow?.106:.067,wind:.21,temp:24};
      const events={bow:bow?1:0,fireworks:fire?1:0,seed:72};
      return Object.assign(Object.create(env),{time,weather,astro,date,events,winter:false,mode:id});
    }
    return {main,sample};
  };

  Apt.spectacleView=id=>id==='rainbow'?
    {eye:[1.376,1.447,-4.33],aim:[1.386,1.604,-5.33],fov:41,frame:1.58}:
    {eye:[1.548,1.354,-4.11],aim:[1.567,1.448,-5.11],fov:26.2,frame:1.52};
  // The angle between a viewing ray and the antisolar point fixes each
  // band on the sky sphere. The darker zone between arcs and extra light
  // inside the primary remain visible through breaks in the cloud sheet.
  Apt.rainbowShader=`
    uniform float sunbow;
    vec3 bowDye(float x,float blur){
      float s=.027+blur;
      vec3 dye=mix(vec3(.652,.456,.887),vec3(.263,.598,1.),smoothstep(.02-s,.31+s,x));
      dye=mix(dye,vec3(.394,.938,.592),smoothstep(.224-s,.493+s,x));
      dye=mix(dye,vec3(1.,.889,.345),smoothstep(.438-s,.688+s,x));
      dye=mix(dye,vec3(1.,.375,.283),smoothstep(.64-s,.941+s,x));
      return dye;
    }
    vec3 afterRain(vec3 src,vec3 ray,vec3 solar,float droplets){
      if(sunbow<.001)return src;
      float a=acos(clamp(-dot(ray,solar),-1.,1.));
      float aa=max(.00023,fwidth(a));
      float bloom=smoothstep(-.004,.103,ray.y);
      float x=(a-.697)/.039;
      float y=(.938-a)/.05;
      float line=(.34+.66*droplets)*bloom*sunbow;
      float envelope=smoothstep(-.39-aa*15.,.216,x)*(1.-smoothstep(.784,1.37+aa*13.,x));
      float second=smoothstep(-.44,.19,y)*(1.-smoothstep(.82,1.49,y));
      float outside=smoothstep(.718,.771,a)*(1.-smoothstep(.886,.961,a));
      float inside=1.-smoothstep(.654,.72,a);
      vec3 tint=bowDye(x,aa*9.);
      vec3 lit=src*(1.-.091*outside*line)+vec3(.046,.04,.034)*inside*line;
      lit=mix(lit,tint+vec3(.183,.118,.113),line*envelope*.325);
      lit=mix(lit,bowDye(y,aa*11.)+.13,line*second*.095);
      lit+=vec3(.028,.029,.036)*line*exp(-67.*abs(a-.708));
      return clamp(lit,0.,1.);
    }`;
})();
