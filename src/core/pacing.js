'use strict';
// The limiter only decides when to draw. Motion, focus and room time all
// consume the elapsed time, even when a cap changes between two frames.
(() => {
  const levels = [
    {id:'eco', label:'节能', scale:.72, samples:0, mirror:5},
    {id:'standard', label:'标准', scale:.88, samples:2, mirror:4},
    {id:'high', label:'高', scale:1, samples:2, mirror:3},
    {id:'ultra', label:'最高', scale:1, samples:4, mirror:3}
  ].map(Object.freeze);
  const caps = ['auto','24','30','60','120','off'];
  Apt.graphicsLevels = Object.freeze(levels);
  Apt.graphicsCaps = Object.freeze(caps);
  Apt.graphicsPreferences = (value,legacy=false) => ({
    quality:legacy&&value?.quality==='high'?'ultra':
      levels.some(q=>q.id===value?.quality)?value.quality:'auto',
    fps:caps.includes(String(value?.fps))?String(value.fps):'auto'
  });
  Apt.quietRate = (life,weather,quiet,background=false) => {
    if(!quiet)return 60;
    const settled=life.phase==='stay'&&life.age>4;
    const movingSky=weather.rain+weather.snow>.008&&life.blackout<.99;
    if(movingSky)return background?30:60;
    if(life.hidden||settled&&life.scene.pose==='sleep')return 20;
    return background||settled?30:60;
  };
  Apt.framePacing = initial => {
    let settings,level,last,due,rate,slow,steady,cooldown,probes;
    let count,span,late,quick,gpuTotal,gpuCount;
    function startWindow(){
      count=span=late=quick=gpuTotal=gpuCount=0;
    }
    function reset(){
      last=due=rate=null;slow=steady=0;
      startWindow();
    }
    function configure(value){
      const next=Apt.graphicsPreferences(value);
      // Changing just the cap should not reallocate a larger surface.
      const keep=next.quality==='auto'&&settings?.quality==='auto'&&next.fps!==settings.fps;
      settings=next;
      if(!keep){
        level=levels.findIndex(q=>q.id===settings.quality);
        if(level<0)level=levels.length-1;
        probes=cooldown=0;
      }
      reset();
    }
    function allow(stamp,auto=60,testing=false){
      const cap=settings.fps==='auto'?auto:settings.fps==='off'?0:Number(settings.fps);
      if(rate!==cap){
        rate=cap;
        due=last===null||!rate?null:last+1000/rate;
        slow=steady=0;startWindow();
      }
      if(rate&&due!==null&&stamp+1<due)return null;
      // Keep the original deadline sequence, including fractional steps.
      if(rate){
        const step=1000/rate;
        due=due===null||stamp-due>=step ? stamp+step : due+step;
      }
      const elapsed=last===null?0:Math.max(0,(stamp-last)*.001);
      last=stamp;
      if(settings.quality==='auto'&&elapsed>0)adapt(elapsed,testing);
      return elapsed;
    }
    function observe(ms){
      if(ms===null){gpuTotal=gpuCount=0;return}
      if(settings.quality==='auto'){gpuTotal+=ms;gpuCount++}
    }
    function adapt(dt,testing){
      if(testing||dt>.5){startWindow();slow=steady=0;return}
      const target=Math.min(30,rate||60);
      count++;span+=dt;
      if(dt<1/54)quick++;
      if(dt>1.35/target)late++;
      if(span<.95)return;
      const measured=count/span,gpu=gpuCount?gpuTotal/gpuCount:0;
      // Ignore the intentional 33/50 ms and 33/67 ms cadence of a 24 cap.
      // Only demand motion-rate headroom if this display has demonstrated it.
      // A single early refresh must not make a stable 50 Hz display look
      // like an overloaded 60 Hz one. Require sustained fast intervals.
      const motion=(!rate||rate>=60)&&quick>=count*.25;
      const overloaded=measured<target*.965||
        target===30&&measured<32&&late/count>.075||
        motion&&measured<53&&gpu>17;
      const spare=motion?measured>=57&&gpu<12:measured>target*.98&&gpu<690/target;
      cooldown=Math.max(0,cooldown-span);
      slow=overloaded?slow+span:0;
      steady=!overloaded&&spare?steady+span:0;
      startWindow();
      if(slow>=1.9&&level>0){
        level--;slow=steady=0;
        cooldown=Math.min(120,12*2**probes);
      }else if(!cooldown&&steady>=10&&level<levels.length-1){
        level++;steady=slow=0;probes=Math.min(4,probes+1);
      }
    }
    configure(initial);
    return {allow,observe,reset,configure,get settings(){return settings},get rate(){return rate},
      get profile(){return levels[level]}};
  };
})();
