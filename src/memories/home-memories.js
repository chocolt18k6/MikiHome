'use strict';
// The apartment keeps only Miki's place in a book, the television playhead
// and a high score. Everything about this shot lives in the current session.
(()=>{
  const {PI,sin,cos,sub,add,mul,unit,dot,clamp,transform,rotation,times,mix}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(t,a,b)=>smooth((t-a)/(b-a));
  const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
  const lerp=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));

  const seasons={spring:'春樱',summer:'夏风',autumn:'秋月',winter:'冬雪',newyear:'元旦',...Apt.festivals};
  const books=Apt.memoryBooks=[
    {title:'海风里的邮局',spreads:96,cloth:0x285862,foil:0xffcd85,ink:0x438a92},
    {title:'满月观测站',spreads:112,cloth:0x413960,foil:0xfadb9b,ink:0x8978ad},
    {title:'草木写生簿',spreads:80,cloth:0x405940,foil:0xffdb9e,ink:0x86ab79}
  ];
  Apt.seasonAt=day=>{
    const event=Apt.festivalAt?.(day);
    if(event)return event;
    const d=new Date(day*86400000),month=d.getUTCMonth()+1;
    if(month===1&&d.getUTCDate()<=7||month===12&&d.getUTCDate()>=29)return 'newyear';
    return month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn';
  };
  const clips={
    greeting:{label:'窗边轻轻挥手',scene:'sillView',age:3.12},
    glance:{label:'从书页上望过来',scene:'sofaBook',age:4.08},
    goodnight:{label:'睡前道晚安',scene:'sleep',age:0},
    shareTea:{label:'也给你留一杯',scene:'dine',age:7.22,focus:[3.99,.858,.9]},
    keepsake:{label:'电视柜上的四季',scene:'sofaFilm',age:4.6,focus:[.622,.572,-3.5]},
    bookmark:{label:'读到的那一页',scene:'sofaBook',age:9.42,focus:[3.492,.814,-1.961]},
    wallpaper:{label:'桌面上的风景',scene:'sillView',age:3.68,focus:[-2.167,1.12,-1.87]}
  };
  for(const [name,clip] of Object.entries(clips))Apt.closeUps[name]={...clip,memory:true};
  const still={
    shareTea:{eye:[4.414,1.174,1.172],aim:[3.943,.856,.864],fov:33,frame:1.28},
    keepsake:{eye:[1.258,.674,-3.329],aim:[.605,.564,-3.501],fov:31,frame:1.46},
    wallpaper:{eye:[-1.524,1.18,-1.872],aim:[-2.173,1.123,-1.872],fov:40,frame:2.17}
  };
  const portraits={
    greeting:[[-.23,1.217,.838],[-.133,1.054,-.106],40],
    glance:[[-.207,1.229,.786],[-.027,.992,-.14],43],
    goodnight:[[-.3,1.476,.934],[-.09,1.328,.045],41],
    bookmark:[[.248,1.229,-.255],[-.032,.797,-.019],43]
  };
  Apt.memoryView=(key,hero)=>{
    if(still[key])return still[key];
    if(!portraits[key])return;
    const [eye,aim,fov]=portraits[key],world=rotation(hero.yaw,hero.x,hero.z);
    return {eye:transform(world,eye),aim:transform(world,aim),fov,frame:key==='bookmark'?1.47:1.1};
  };

  // Only start a glance if the seated face is visible and the direction
  // is within a comfortable turn. Take a single bearing, never follow pans.
  function bearing(hero,cam,preview=false,facing=hero.yaw){
    if(!cam?.eye)return null;
    const head=[hero.x,hero.seat?1.056:1.412,hero.z];
    if(!preview){
      const [x,y,z]=transform(cam.view,head);
      if(z>-.7||Math.abs(x)>-.88*z*cam.lens[0]||Math.abs(y)>-.89*z*cam.lens[1])return null;
    }
    const [x,y,z]=transform(rotation(-facing),sub(cam.eye,head),0);
    const yaw=Math.atan2(x,z),pitch=-Math.atan2(y,Math.hypot(x,z));
    if(!preview&&(Math.abs(yaw)>1.17||Math.abs(pitch)>.49))return null;
    return {yaw:clamp(yaw,-1.03,1.03),pitch:clamp(pitch,-.37,.31)};
  }
  const length={glance:2.81,greeting:3.77,goodnight:3.96};
  function gestures(hero){
    const {life}=hero;
    let shot,heading,stillFor=0,elapsed=0,wait=0,lastPlan,clip,observedCut;
    let lastWave=-Infinity,joinedAt=-Infinity,joinedRun=0,welcomed=0;
    return (dt,{view,cam,frequency},daily)=>{
      const {scene,phase,age,plan,closeUp}=life;
      const normal=frequency==='normal',enabled=frequency!=='off';
      const axes=cam?.view?[cam.view[2],cam.view[6],cam.view[10]]:null;
      const same=shot===view?.id&&axes&&heading&&dot(axes,heading)>.997;
      if(!same||!daily||!enabled){
        stillFor=0;heading=axes;shot=view?.id;
      }else stillFor+=dt;
      if(daily&&enabled)elapsed+=dt;
      const visible=daily&&enabled&&!life.hidden&&!life.private&&!life.away&&!life.transfer;
      const near=view?.room===life.room||
        (view?.room==='kitchen'&&life.room==='living')||(view?.room==='living'&&life.room==='kitchen');
      const bedtime=scene.id==='sleep'&&view?.room==='bed';
      life.offerNight=!!(visible&&bedtime&&elapsed-lastWave>40&&near&&bearing(hero,cam,false,-2.67));
      if(observedCut!==life.cutId){observedCut=life.cutId;clip=null;stillFor=0}
      if(clip&&(clip.plan!==plan||clip.phase!==phase||age>=clip.start+length[clip.kind]))clip=null;
      const launch=(kind,start,pose)=>{
        clip={kind,start,plan,phase,...pose};
        lastPlan=plan;
        if(daily){
          if(kind!=='glance')lastWave=elapsed;
          wait=elapsed+(normal?180:360)+(normal?93:168)*((plan.seed>>>0)/4294967296);
        }
      };
      if(clip&&clip.leaving==null&&!(daily&&enabled||closeUp===clip.kind))clip.leaving=age;
      const focus=life.focus;
      if(focus?.joined&&joinedRun!==focus.run){
        joinedRun=focus.run;joinedAt=elapsed;
      }
      // A single, quiet acknowledgement once the screen is up. If the
      // viewer is elsewhere she simply continues to work. No camera move.
      if(!clip&&focus?.joined&&scene.pose==='work'&&welcomed!==focus.run&&visible&&
        near&&phase==='stay'&&stillFor>1&&elapsed-joinedAt>1.3&&elapsed-joinedAt<8&&
        !plan.read(age).name&&!plan.read(age+length.glance).name){
        const pose=bearing(hero,cam);
        if(pose){launch('glance',age,pose);welcomed=focus.run}
      }
      if(!clip){
        if(phase==='goodnight'&&age<.36&&(visible||closeUp==='goodnight')){
          launch('goodnight',.17,bearing(hero,cam,true)||{yaw:0,pitch:0});
        }else if((closeUp==='greeting'||closeUp==='glance')&&age<clips[closeUp].age+.52){
          launch(closeUp,clips[closeUp].age+.22,bearing(hero,cam,true)||{yaw:0,pitch:0});
        }else if(visible&&near&&phase==='stay'&&age>5.4&&life.weight>.995&&
            lastPlan!==plan&&stillFor>(normal?15:34)&&elapsed>Math.max(wait,normal?31:69)&&
            !scene.lying&&!scene.curl&&!scene.pillow&&!scene.snapshot&&
            (!life.next||life.next.at-life.now>2.5)){
          const listening=scene.pose==='listen';
          const free=scene.pose==='view'||scene.pose==='watch'||listening;
          const held=scene.pose==='read'||scene.pose==='phone';
          const pose=(free||held)&&bearing(hero,cam);
          if(pose){
            const kind=free&&elapsed-lastWave>(normal?270:510)?'greeting':'glance';
            const cue=plan.read(age),a=cue.clock%16.2;
            // Leave page turns, message swipes and expressive beats intact.
            // On the sofa, wait until her eyes open and both hands are off
            // the ear pads. The adjustment lasts longer than a greeting.
            const safe=scene.pose==='read'?a<8.15:
              scene.pose==='phone'?cue.clock%7.8>1.96&&cue.clock%7.8<2.45:
              !listening||age%18.9>12.44&&!Apt.headsetAt(life).adjust&&
                !Apt.headsetAt({phase,age:age+length[kind]}).adjust;
            if(!cue.name&&safe&&!plan.read(age+length[kind]+.15).name)launch(kind,age,pose);
          }
        }
      }
      const amount=clip?.leaving!=null?1-ramp(age,clip.leaving,clip.leaving+.49):1;
      life.ack=clip&&amount>0?{kind:clip.kind,t:age-clip.start,yaw:clip.yaw,pitch:clip.pitch,amount}:null;
    };
  }

  Apt.homeMemories=hero=>{
    const {life,game}=hero;
    const store=Apt.homeStore;
    const saved=store?.section?.('memories')||{};
    const number=(n,cap)=>Number.isFinite(n)?clamp(Math.floor(n),0,cap):0;
    let volume=number(saved.volume,books.length-1);
    let spread=number(saved.spread,books[volume].spreads-1);
    let finished=saved.finished===true&&spread===books[volume].spreads-1;
    let best=number(saved.best,999999);
    let programme=typeof saved.programme==='string'&&Object.hasOwn(Apt.programmes,saved.programme)?saved.programme:'';
    let seconds=programme?number(saved.seconds,Apt.programmes[programme].length-1):0;
    const remember=values=>{Object.assign(saved,values);store?.changed?.()};
    const acknowledge=gestures(hero);
    let previewPlan,activePlan,turns=0,wasDaily=false,scored=false;
    let currentDay,currentSeason,overlap=false,blockedRun=false,sampleSpread=0;
    game.best=best;
    const state=life.memory={volume,spread,best,day:0,season:'winter',tea:false};
    function update(dt,options={}){
      const {debug=false,frequency='rare',season='auto'}=options;
      const {scene,plan,screen,phase,age}=life;
      const day=Math.floor((life.now||0)/1440);
      if(day!==currentDay){
        currentDay=day;currentSeason=Apt.seasonAt(day);
        overlap=currentSeason==='valentine'&&Apt.lunarWeek(day);
      }
      state.day=day;
      const forced=debug&&Object.hasOwn(seasons,season);
      state.season=forced?season:currentSeason;
      // February 14 can fall on the eve or in the first days of Spring Festival.
      state.lunarAccent=!forced&&overlap;
      if(life.preview||life.closeUp)previewPlan=plan;
      // resume() clears the preview flag before the gesture winds down.
      // Keep the entire outgoing plan detached, even for a matching scene.
      const daily=!debug&&plan!==previewPlan&&!life.preview&&!life.closeUp;
      const fresh=activePlan!==plan;
      const first=daily&&(fresh||!wasDaily);
      const reading=scene.pose==='read'&&phase==='stay';
      const playing=game.active&&(screen==='game'||scene.prop==='console');
      const film=screen==='film'&&!life.repeatTV;
      const clock=reading?plan.read(age).clock:0;
      const step=Math.floor((clock+1.94)/16.2);
      if(fresh){scored=false;life.recordAt=null}
      if(!daily){
        if(playing)blockedRun=true;
        // A preview may turn visible pages, but a replay always comes back
        // to the real bookmark. Do not charge this progress to the book.
        if(fresh||wasDaily)sampleSpread=spread;
        if(!fresh&&reading&&step===turns+1)sampleSpread=Math.min(sampleSpread+1,books[volume].spreads-1);
      }else{
        if(fresh&&scene.pose==='read'&&finished){
          volume=(volume+1)%books.length;spread=0;finished=false;
          remember({volume,spread,finished});
        }
        if(!first&&reading&&step===turns+1&&!finished){
          if(spread+1<books[volume].spreads)spread++;
          else finished=true;
          remember({volume,spread,finished});
        }
        if(!playing||!game.score||fresh)blockedRun=false;
        if(playing&&!blockedRun&&game.score>best){
          best=game.score;remember({best});
          // Once per session is enough for the little relieved smile.
          if(!scored){life.recordAt=life.seconds;scored=true}
        }
        game.best=best;
        if(first&&scene.screen==='film'&&programme&&!life.repeatTV){
          life.programme=programme;life.airTime=seconds;
        }
        if(film&&Apt.programmes[life.programme]){
          const t=Math.floor(life.airTime);
          if(programme!==life.programme||seconds!==t){
            programme=life.programme;seconds=t;remember({programme,seconds});
          }
        }
      }
      wasDaily=daily;activePlan=plan;turns=step;
      // Leave the spare setting in place until the meal is cleared.
      state.tea=life.closeUp==='shareTea'||life.closeUp==='together'||(daily&&frequency!=='off'&&
        (!!life.traces?.table||scene.pose==='work'&&(life.focus?.active||life.atTableTogether)&&!!hero.seat||
          scene.pose==='meal'&&
          (phase==='stay'||phase==='finish'||phase==='seat'||phase==='rise')));
      state.volume=volume;state.spread=daily?spread:sampleSpread;state.best=best;
      state.turning=clock%16.2>12.4&&clock%16.2<14.26;
      acknowledge(dt,options,daily);
    }
    function status(){
      return {book:books[volume].title,page:spread*2+1,best,programme:Apt.programmes[programme]?.label||'',
        seconds,season:seasons[state.season]+(state.lunarAccent?' · 春节':'')};
    }
    return {update,status};
  };

  // An acknowledgement borrows only a few seconds of her current activity.
  // The eyes arrive first. A smile lingers as she returns to the page.
  Apt.memoryMoment=(hero,m)=>{
    const {life}=hero,{ack,scene}=life;
    if(life.recordAt!=null&&hero.game.active){
      const proud=pulse(life.seconds-life.recordAt,.16,.65,1.31,2.04);
      m.smile+=.38*proud;m.tilt+=.045*proud;m.joy+=.16*proud;
    }
    if(life.memory?.tea&&scene.pose==='meal'&&life.phase==='stay'){
      const check=pulse(life.age,9.3,9.91,10.53,11.16);
      m.nod-=.241*check;m.tilt-=.07*check;m.smile+=.41*check;m.away+=.82*check;
    }
    if(!ack||ack.t<0||m.touch)return;
    const {t,yaw,pitch,kind,amount:w}=ack;
    const short=kind==='glance',night=kind==='goodnight';
    const look=pulse(t,.16,short?.79:1.02,short?1.36:2.22,short?2.36:3.38)*w;
    const eyes=pulse(t,.02,.26,short?1.05:1.94,short?1.74:2.57)*w;
    const smile=pulse(t,.33,short?1.03:1.26,short?1.46:2.46,short?2.77:3.67)*w;
    const dip=pulse(t,1.04,1.46,1.53,2.17)*w;
    const tilted=(yaw>0?1:-1)*(night?.117:.077);
    m.turn+=(scene.id==='sillView'?.38:.19)*yaw*look;m.lean-=.023*look;
    m.away=mix(m.away,1,eyes);
    m.eyeX=mix(m.eyeX,.009*yaw,eyes)+.042*clamp(yaw*2,-1,1)*(eyes-look);
    m.eyeY=mix(m.eyeY,.012*pitch,eyes)-.032*(eyes-look);
    m.smile=mix(m.smile,night?.78:short?.64:.89,smile);
    m.joy+=(night?.35:short?.13:.27)*dip;m.lids+=(night?.12:.044)*smile;
    m.blink=Math.max(m.blink,pulse(t,short?1.36:2.2,short?1.48:2.36,short?1.52:2.41,short?1.67:2.63)*w);
    if(scene.pose==='read'||scene.pose==='phone')m.gripY-=.035*look;
    m.ack={yaw,pitch:pitch+(night?.085:.039)*dip,tilt:tilted,look};
    if(!short){
      const lift=pulse(t,night?.25:.32,night?1.38:1.21,night?2.25:2.32,night?3.62:3.44)*w;
      const swing=pulse(t,1.03,1.35,2.17,2.56)*sin((t-1.19)*(night?6.3:8.62));
      m.lift+=.027*lift;
      m.wave={lift,swing,night,yaw};
    }
  };

  // A softly open palm. Solve from the current wrist position so the same
  // wave works both with a hand resting on the knees and standing by the bed.
  Apt.memoryWaveRig=({bind,limbs,head,basis,transpose,align,blend,spin,off})=>{
    const l=limbs[0],{arm,fore,elbow,hand,tips,thumbs}=l;
    const upper=off(arm,fore),lower=off(fore,hand);
    const a=Math.hypot(...upper),b=Math.hypot(...lower);
    return (frame,{lift:k,swing,night,yaw})=>{
      if(k<.00001)return;
      const bone=i=>frame.subarray(i,i+16);
      const at=i=>transform(bone(i),bind.get(i));
      const put=(i,rot,p)=>{
        const m=bone(i);m.set(rot);m.set(sub(p,transform(rot,bind.get(i),0)),12);
      };
      const shoulder=at(arm),joint=at(fore),wrist=at(hand);
      // At the studio door the near palm would pass across her eyes. Open
      // the elbow outwards in that shot, keeping the greeting beside her face.
      const side=.93*clamp(yaw+.20,-.87,0);
      const offset=transform(rotation(side),[-.282+.038*swing,night?-.092:-.045,.201-.011*swing],0);
      const goal=add(at(head),offset);
      const arc=sin(PI*k);
      const target=add(lerp(wrist,goal,k),[-.093*arc,.013*arc,(night?.194:.092)*arc]);
      const d=sub(target,shoulder),n=unit(d);
      const len=clamp(Math.hypot(...d),Math.abs(a-b)+.014,a+b-.001);
      const along=(a*a-b*b+len*len)/(2*len);
      const pole=lerp(unit(sub(joint,shoulder)),[-.36,-1,.034],smooth(k/.74));
      const normal=unit(sub(pole,mul(n,dot(pole,n))));
      const u=add(mul(n,along),mul(normal,Math.sqrt(Math.max(0,a*a-along*along))));
      const v=sub(mul(n,len),u);
      const upperPose=times(align(sub(joint,shoulder),u),bone(arm));
      const old=bone(hand).slice(),guide=[-.12,0,1],w=smooth(k/.95);
      const forward=[.064+(night?.18:.282)*swing,1,.084];
      const across=[1,.01,-.58*yaw];
      const axis=basis(forward,across),final=times(axis,l.palm);
      const from=align(sub(wrist,joint),guide),to=align(guide,v);
      const start=times(from,old),end=times(align(forward,guide),final);
      const neutral=times(spin(guide,night?.56:-1.05),start);
      const turn=blend(blend(start,neutral,w),blend(neutral,end,w),w);
      const reach=times(to,turn);
      let palm=blend(reach,final,ramp(k,.702,.996));
      // During a lift, the fingers follow the forearm before fanning out.
      // Keep a compliant joint limit even if the initial palm points down.
      const fingers=unit(transform(palm,off(hand,l.finger),0));
      const bend=Math.acos(clamp(dot(fingers,unit(v)),-1,1));
      if(bend>.48){
        const bound=.48+.15*Math.tanh((bend-.48)/.15);
        palm=times(blend(rotation(0),align(fingers,v),w*(1-bound/bend)),palm);
      }
      const sleeve=times(to,times(from,bone(fore)));
      const cuff=times(align(transform(palm,lower,0),v),palm);
      const forePose=blend(sleeve,cuff,.77*w);
      const elbowAt=add(shoulder,u);
      put(arm,upperPose,shoulder);
      put(elbow,blend(bone(elbow),blend(upperPose,forePose,.5),smooth(k/.36)),elbowAt);
      put(fore,forePose,elbowAt);put(hand,palm,add(elbowAt,v));
      const follow=times(palm,transpose(old));
      for(const [f,chain] of [...tips,thumbs].entries()){
        let parent=hand,r=palm;
        for(const [j,boneId] of chain.entries()){
          const angle=f===4?.37+.11*j:.044+.041*f+.079*j;
          const s=f===4?.73-.173*j:(1.47-f)*(.123-.014*j);
          const dir=transform(axis,[cos(angle),s,-sin(angle)],0);
          const rest=j===2?off(chain[1],chain[2]):off(chain[j],chain[j+1]);
          r=times(align(transform(r,rest,0),dir),r);
          put(boneId,blend(times(follow,bone(boneId)),r,w),transform(bone(parent),bind.get(boneId)));
          parent=boneId;
        }
      }
    };
  };
})();
