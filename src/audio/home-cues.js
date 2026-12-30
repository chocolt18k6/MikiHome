'use strict';
// Sample contact edges in real animation time. Seeking, posing for a still
// or returning from a hidden tab only primes the next edge, never a backlog.
Apt.homeCues=(rand=Math.random)=>{
  let last,storm=0,nextRumble=145+rand()*142,keys=0,cloth=0,voice=0;
  const tones={};
  function variant(type,n){
    const old=tones[type];
    let i=Math.floor(rand()*(old==null?n:n-1));
    if(i>=old)i++;
    tones[type]=i;
    return i;
  }
  const crossed=(a,b,t)=>a<t&&b>=t;
  const cycle=(a,b,t,span)=>Math.floor((a-t)/span)<Math.floor((b-t)/span);
  const hit=(a,b)=>b?.some((v,i)=>v>.39&&a?.[i]<=.39);
  return (dt,hero,weather,play)=>{
    const {life:l,x,z,seat,walkPhase}=hero;
    const {phase,scene,age,controls:c,moment:m,seconds}=l,{pose}=scene;
    const now={phase,id:scene.id,age,cut:l.cutId,t:seconds,c,beat:m?.name,u:m?.u,
      clock:m?.clock,down:seat?.down||0,rest:seat?.rest||0,fridge:l.fridge,entry:l.entry,
      // The sole brushes first, followed by the contact transient ~100 ms later.
      step:walkPhase==null?null:(walkPhase+1.76)%(Apt.stride.frames/2),doors:l.doors.slice()};
    const a=last;
    last=now;
    if(!a||dt<=0||!Number.isFinite(dt)||dt>.35||seconds-a.t>.38||seconds<a.t||a.cut!==l.cutId){
      keys=cloth=voice=0;
      storm=0;
      return;
    }
    const at=[x,seat?1:1.21,z];
    function sound(name,level,from=at,channel='actions',pitch=1){
      const spread=channel==='voice'?.021:.053;
      play(name,level*(.846+.154*rand()),from,channel,pitch*(1+spread*(2*rand()-1)));
    }
    // Heavy rain has to persist for minutes. Thunder is distant and never
    // coincides with a weather preset change, loading screen or a jump cut.
    if(weather.rain>.79){
      storm+=dt;
      if(storm>nextRumble){
        sound('rumble',.058,null,'ambience',.77);
        storm=0;nextRumble=229+rand()*248;
      }
    }else storm=0;
    if(l.away||l.private||l.hidden)return;
    const same=a.id===scene.id&&a.phase===phase;
    const tick=t=>same&&crossed(a.age,age,t);
    const beat=t=>m?.name&&m.name===a.beat&&crossed(a.u,m.u,t);
    function rustle(name,level=.095){
      if(seconds<cloth)return;
      sound(name,level);cloth=seconds+2.3+rand()*1.67;
    }
    if(now.step!=null&&a.step!=null&&now.step<a.step&&!hero.pivot&&hero.action==='free'){
      const rug=Math.abs(x-2.795)<1.745&&Math.abs(z+2.36)<1.54||
        Math.abs(x+1.35)<.819&&Math.abs(z+1.83)<.902;
      const id=rug?7+variant('carpet',3):variant('wood',7);
      sound('step'+id,rug?.069:.104,[x,.07,z],'actions',.87+rand()*.075);
    }
    if(crossed(a.down,now.down,.68)){
      sound(['sofa','guest','bed'].includes(seat?.place.id)?'cushion':'shift',.127);
      cloth=seconds+1.42;
    }
    if(crossed(now.down,a.down,.69))rustle('cloth');
    if(crossed(a.rest,now.rest,.48)||crossed(now.rest,a.rest,.66))
      rustle(scene.spot==='sofa'?'shift':'blanket',.109);
    if(crossed(a.fridge,l.fridge,.033))sound('seal',.114,Apt.coldCan,'actions',.87);
    if(crossed(l.fridge,a.fridge,.028))sound('shut',.102,Apt.coldCan,'actions',.83);
    if(crossed(a.entry,l.entry,.05))sound('latch',.124,[0,1,4.7],'actions',.84);
    if(crossed(l.entry,a.entry,.036))sound('shut',.111,[0,1,4.7],'actions',.7);
    for(let i=0;i<2;i++)if(crossed(now.doors[i],a.doors[i],.033))
      sound('shift',.067,[i?-.56:-3.22,1,-.07],'actions',.82);
    if(phase==='remote'&&tick(.92))sound('pad2',.076);
    if(phase==='brew'&&tick(1.33))sound('pad2',.052,Apt.brewKey,'actions',.88);
    if(phase==='replace'&&tick(2.19))sound('cup',.063,Apt.coffeePoint,'actions',.87);
    if(phase==='finish'&&pose==='meal'&&tick(.23))sound('dish',.076,Apt.plate);
    if(!same||phase!=='stay')return;
    if(pose==='read'&&cycle(a.clock,now.clock,12.48,16.2)){
      const i=variant('paper',3);
      sound('page'+i,.169,at,'actions',[.84,1,1.04][i]);
    }
    if(pose==='soda'){
      if(tick(Apt.popTime-.083))sound('open',.094,at,'actions',.9);
      if(tick(Apt.popTime+.05))sound('fizz',.074);
    }
    if(pose==='meal'&&tick(Apt.setCupAt-.069))sound('cup',.087,Apt.mealCup(l).at);
    if(pose==='meal'&&cycle(a.age,age,1.91,Apt.bitePeriod)&&(age<6||rand()<.65))
      sound(rand()>.4?'spoon':'dish',.089,Apt.plate,'actions',.89);
    if(c&&l.weight>.95&&seconds>=keys&&c.kind===a.c?.kind&&!(c.laptop&&l.focus?.active)){
      const input=hit(a.c.clicks,c.clicks)?'mouse':hit(a.c.press,c.press)?'key':
        hit(a.c.presses,c.presses)?'pad':'';
      if(input){
        // A held key is silent. Leave gaps between clusters of input.
        keys=seconds+.55+rand()*1.13;
        // Once she has settled in, only the occasional firmer presses
        // carry across the room. Long quiet gaps avoid a metronome effect.
        if(age>11&&rand()<.35)keys+=4.2+rand()*8.9;
        const keyboard=input==='key',mouse=input==='mouse';
        if(c.laptop)keys+=3.8+rand()*7.1;
        sound(input+variant(input,keyboard?6:mouse?3:5),c.laptop?.053:keyboard?.109:.087,
          mouse?c.mouse:c.laptop?Apt.tableKeys.left:keyboard?[-1.89,.8,-1.71]:at,'actions',.895);
      }
    }
    if(m?.name==='shift'&&beat(.26))rustle(seat?'shift':'cloth',.104);
    if(m?.name==='hair'&&beat(.49))rustle('sleeve',.072);
    if((scene.side||scene.prone)&&tick(1.04))rustle('cloth');
    if(['sway','reach','shoulder'].includes(pose)&&tick(.76))rustle('sleeve',.083);
    if(seconds>=voice){
      const name=m?.name==='yawn'&&beat(1.42)?'yawn':
        ['film','message'].includes(m?.name)&&beat(1.12)?'smile':
        m?.name==='settle'&&beat(2.24)?'sigh':'';
      if(name&&(l.closeUp||name==='yawn'||rand()<(name==='smile'?.46:.25))){
        sound(name,name==='sigh'?.089:.113,at,'voice');
        voice=seconds+102+rand()*99;
      }
    }
  };
};
