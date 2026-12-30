'use strict';
// Quiet activity layered on the existing agenda. All times are in animation
// seconds. A camera, shadow or reflection may sample the same moment twice.
(()=>{
  const {sin,cos,clamp,mix,PI}=Apt;
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const smooth=(t,a,b)=>ease((t-a)/(b-a));
  const wave=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));

  // The debug cuts choose a start within a real activity. The same gestures
  // and contact constraints are used during an ordinary day.
  Apt.closeUps={
    message:{label:'读到有趣的消息',scene:'sofaPhone',age:4.23,beat:'message'},
    pages:{label:'视线跟着翻页',scene:'sofaBook',age:9.32},
    distance:{label:'从书里抬起头',scene:'sillRead',age:3.8,beat:'distance'},
    taste:{label:'尝一口饭',scene:'dine',age:1.6},
    play:{label:'游戏过关',scene:'deskPC',age:3.1},
    film:{label:'看到有趣的一幕',scene:'sofaFilm',age:4,beat:'film'},
    hair:{label:'把头发拨到耳侧',scene:'window',age:4,beat:'hair'},
    wake:{label:'刚睡醒的片刻',scene:'sleep',age:0},
    tired:{label:'轻揉眼角',scene:'sofaFilm',age:4,beat:'rub'},
    yawn:{label:'掩口打哈欠',scene:'sofaFilm',age:4,beat:'yawn'},
    shift:{label:'在沙发上换个坐姿',scene:'sofaFilm',age:4,beat:'shift'},
    settle:{label:'靠窗歇一会儿',scene:'sillView',age:4,beat:'settle'},
    sideRoll:{label:'窗边翻身侧躺',scene:'napSide',age:.10},
    proneRoll:{label:'沙发翻身趴读',scene:'sofaProne',age:.12},
    pantry:{label:'打开冰箱',scene:'fridge',age:2.18,focus:[4.665,1.412,4.251]},
    service:{label:'今日餐盘',scene:'dine',age:1.52,focus:[3.387,.842,.4]},
    tvShow:{label:'客厅放映',scene:'sofaPillow',age:4.5,focus:[.505,1.18,-3.49]},
    brew:{label:'冲一杯咖啡',scene:'coffee',age:.14,focus:[2.939,1.155,2.311]},
    coffee:{label:'窗前喝咖啡',scene:'coffee',age:1.22},
    tea:{label:'吹一吹热茶',scene:'sillTea',age:1.78},
    notes:{label:'双手打字',scene:'study',age:1.16},
    chat:{label:'使用 ChatGPT',scene:'deskChat',age:13.67,focus:[-2.165,1.124,-1.869]},
    together:{label:'一起专注',scene:'work',age:3.26},
    cookie:{label:'咬一口曲奇',scene:'sofaCookie',age:1.64},
    chips:{label:'捏起薯片',scene:'sofaChips',age:1.64},
    headset:{label:'戴上耳机',scene:'sofaListen',age:.21},
    cuddle:{label:'把靠枕抱过来',scene:'sofaPillow',age:.15},
    skyline:{label:'落地窗外',scene:'window',age:3.8,focus:[2.558,1.426,-5.64]}
  };
  // Random access noise, independent of the route RNG and frame rate.
  function sample(seed,i){
    let v=seed+Math.imul(i,0x9e3779b9)|0;
    v=Math.imul(v^(v>>>16),0x7feb352d);
    v=Math.imul(v^(v>>>15),0x846ca68b);
    return ((v^(v>>>16))>>>0)/4294967296;
  }
  const duration={message:4.4,distance:7.6,hair:4.65,rub:4.52,yawn:5.94,
    film:4.55,settle:7.4,consider:5.25,look:6.25,shift:7.6,doze:7.4};
  // A long pause stops the page and the finger on the phone together.
  // A smooth brake before and after the hold preserves the swipe velocity.
  const heldTime=(t,length)=>{
    const a=.32;
    if(t<=0)return 0;
    if(t>=length+a)return length;
    const brake=u=>a*(u*u*u-.5*u*u*u*u);
    if(t<a)return brake(t/a);
    if(t>length)return length-brake((length+a-t)/a);
    return t-a*.5;
  };
  Apt.planMoments=(scene,seed,minute,clip)=>{
    const {pose,lying,curl}=scene;
    const late=minute<330||minute>1280;
    const phone=pose==='phone',book=pose==='read';
    const slow=late?'doze':'settle';
    const list=phone?['message','consider','message','shift']:
      book?(scene.prone?['consider','shift']:['distance','consider','shift']):
      pose==='watch'?(lying||curl||scene.pillow?['film','settle','shift',slow]:
        ['film','rub','shift','film',late?'yawn':'hair','settle','look']):
      pose==='view'?((scene.spot==='window'||scene.snapshot)?['look','hair','shift','settle','look']:
        ['settle','look','shift','look',slow]):
      pose==='floor'?['look','settle','shift']:
      scene.screen==='game'||pose==='play'?['shift']:null;
    const pick=i=>sample(seed,i+939);
    let index=0,paused=0,lastAge=0,prev='',current;
    function next(){
      const j=index++*5;
      let name=list[(Math.floor(pick(j)*list.length)+index)%list.length];
      if(name===prev)name=list[(list.indexOf(name)+1)%list.length];
      prev=name;
      let at;
      if(phone||book){
        // Stop after the thumb lifts, or halfway down a page. Leave the
        // first spread uninterrupted so the first page turn is always visible.
        const cycle=phone?7.8:16.2;
        const wait=phone?2+Math.floor(4*pick(j+1)):1+Math.floor(3*pick(j+1));
        const base=current?Math.floor(current.clock/cycle)+wait:book?1:1+Math.floor(pick(j+1)*2);
        at=base*cycle+(phone?(pick(j+2)<.5?1.92:5.53):3.21+1.99*pick(j+2));
      }else{
        at=current?current.clock+24+pick(j+1)*36:8+pick(j+1)*12;
      }
      if(index===1&&clip){
        name=clip.beat||name;
        at=clip.beat?clip.age+(phone?1.30:1.04):at;
      }
      if(scene.snapshot&&index===1)at=Math.max(22,at);
      const hold=phone||book?duration[name]-.37:0;
      return {name,start:at+paused,clock:at,hold,span:duration[name],strength:.78+.22*pick(j+3)};
    }
    if(list)current=next();
    // Only keep the current appointment, including during a paused clock.
    function read(age){
      if(!list)return {clock:age};
      if(age<lastAge){index=paused=0;prev='';current=null;current=next()}
      lastAge=age;
      while(age>current.start+current.span){
        paused+=current.hold;
        current=next();
      }
      const u=age-current.start;
      const clock=age-paused-(current.hold?heldTime(u,current.hold):0);
      return u<0?{clock}:{clock,name:current.name,u,strength:current.strength};
    }
    return {read,seed};
  };

  // The eyes lead each new fixation. The head catches up over several
  // tenths of a second and holds; it doesn't continually chase a sine wave.
  function fixate(seed,t,period,lag,settle){
    const i=Math.floor(t/period),u=t/period-i;
    const start=.13+.41*sample(seed,3*i+2);
    const f=ease(((u-start)*period-lag)/settle);
    return [0,1].map(k=>2*mix(sample(seed,3*i-3+k),sample(seed,3*i+k),f)-1);
  }
  function eyelids(seed,t,night){
    const rate=4.19,i=Math.floor(t/rate);
    const at=.33+2.82*sample(seed,5*i);
    const u=t-i*rate-at;
    const s=.82+.53*sample(seed,5*i+1)+.25*night;
    const close=time=>wave(time,0,.078*s,.117*s,.268*s);
    const twice=sample(seed,5*i+2)<.116;
    return Math.max(close(u),twice?close(u-.356*s):0);
  }
  // One shared trajectory for the film and the direction of her gaze.
  Apt.paperPlane=(t,u=-1)=>{
    const dip=wave(u,0,.42,.47,.87),rise=wave(u,.48,1.07,1.31,2.24);
    return [284+45*sin(.68*t)+29*rise,177+26*sin(t*1.74)+11*sin(t*2.47)+36*dip-25*rise,
      .096*cos(1.74*t)+.224*dip-.193*rise];
  };

  Apt.sampleMoments=hero=>{
    const {life,seat,game}=hero,{seconds:t,scene,phase,plan,minute}=life;
    const {pose,lying,side,prone}=scene;
    const age=life.age+life.gestureStart,seed=plan.seed;
    const waking=phase==='wake';
    const steady=phase==='stay'||phase==='finish';
    const active=steady?ease((life.weight-.79)/.21):0;
    const nap=pose==='sleep';
    const asleep=nap?smooth(seat?.rest||0,.71,.966):0;
    const night=1-smooth(minute,210,394)+smooth(minute,1200,1410);
    const drowsy=nap?0:night*(pose==='watch'||pose==='view'?1:.44);
    const pick=steady?plan.read(age):{clock:age};
    // The paper plane has its own comic cue. Other films time reactions
    // to the picture so a chuckle never lands on the cockpit alarm.
    const comedy=pick.name==='film'&&life.programme==='plane'&&life.airTime>=pick.u&&
      life.airTime-pick.u+duration.film<=Apt.programmes.plane.length;
    const name=waking?'rub':pick.name==='film'&&!comedy?undefined:pick.name;
    const u=waking?life.age-.54:pick.u||0;
    const w=waking?1:active*(pick.strength||1);
    const seedTime=t+sample(seed,72)*9;
    const [x,y]=fixate(seed,seedTime,3.06,0,.121);
    const [hx,hy]=fixate(seed,seedTime,3.06,.136,.61);
    const [wx,wy]=fixate(seed^355,t,11.6,.31,2.58);
    const blink=eyelids(life.blinkSeed,t,drowsy);
    const breath=sin(1.54*t+.32*sin(t*.733)+.48*sin(t*.218));
    const m={name,u,clock:pick.clock,breath,blink,asleep,alert:0,pout:0,gasp:0,open:0,
      smile:.112+.055*hy,joy:0,lids:.044+.038*drowsy,
      yaw:0,nod:0,tilt:0,bend:0,lean:0,turn:0,lift:0,weight:0,foot:0,scoot:0,adjust:0,
      gripY:0,gripZ:0,gripRoll:0,away:0,touch:null,
      eyeX:.009*x+.011*(x-hx),eyeY:.006*y+.007*(y-hy)};
    const push=(a,b,c,d)=>wave(u,a,b,c,d)*w;
    const view=pose==='view'||pose==='floor';
    const playing=pose==='pc'||pose==='play'||pose==='pad';
    const holding=pose==='phone'||pose==='read'||pose==='play';
    const loose=!lying&&pose!=='meal'&&pose!=='fridge'&&pose!=='soda';
    if(asleep>.001){
      m.smile=.029;m.lids+=asleep;
      // Little head turns and a soft exhale without waking her.
      m.yaw=.044*wx*asleep;
      m.nod=.009*breath*asleep;
      m.open=(.036+.026*breath)*asleep;
    }
    if(!nap&&steady){
      const freedom=lying?.18:holding?.28:playing?.46:view?1:.58;
      m.yaw=.127*hx*active*freedom;
      m.nod=.064*hy*active*freedom;
      m.tilt=(.071*wx-.035*hx)*active*freedom;
      if(!loose)m.yaw=m.nod=m.tilt=0;
      // Move the ribcage first. The feet and the gripped object are
      // constrained independently by the full-body pose solver.
      const easy=loose&&!scene.curl?active:0;
      m.lean=.032*wx*easy;
      m.turn=.051*wy*easy;
      m.bend=.027*hy*easy;
      m.weight=!seat&&(view||pose==='phone')?(.019*wx+.006*hx)*easy:0;
      m.foot=seat?.place.kind==='sofa'&&!scene.curl&&!lying?
        active*wave((seedTime%17.3),3.7,4.6,6.1,7.6):0;
      if(holding){
        m.gripY=.006*wy*active;m.gripZ=.004*wx*active;
        m.gripRoll=.036*hx*active;
      }
      if(view){
        m.nod+=.039*wy*active;
        m.smile+=.087*(1+wx)*active;
        m.eyeX+=.018*(x-hx)*active;
      }
      if(pose==='read'){
        // Dwell on small groups of words. A fast return crosses the margin.
        const a=pick.clock%16.2;
        const page=(a+2.02)%16.2;
        const scanning=clamp(page/13.91)*16;
        const line=scanning%1;
        const scan=1-2*(.29*smooth(line,.11,.19)+.33*smooth(line,.41,.51)+
          .38*smooth(line,.72,.81)-smooth(line,.875,1));
        // Begin at the top of the new sheet. Eyes cross the gutter first,
        // then the chin rises and settles into the next downward scan.
        const reset=smooth(scanning,7.87,8.04);
        const row=scanning-8*reset;
        const paper=wave(a,11.91,12.43,14.3,14.94);
        const headReset=smooth(scanning,7.99,8.67);
        const readable=active*(1-paper);
        m.eyeX=active*mix(.019*(1-2*reset)+.012*scan,.024-.046*smooth(a,12.62,13.83),paper);
        m.eyeY=active*mix(.0039*row-.014,-.018,paper);
        m.nod+=.035*readable*((scanning-8*headReset)/4-1);
        m.yaw+=.032*readable*(1-2*headReset);
        m.lids+=.068*active;
      }else if(pose==='phone'){
        const a=pick.clock%7.8;
        const swipe=wave(a,.74,1.62,1.88,2.48)+wave(a,4.57,5.19,5.5,6.12);
        m.eyeY+=active*(.011-.024*swipe);
        m.nod+=active*(.012-.029*swipe);
        m.lids+=active*.04;
      }else if(pose==='watch'){
        const cue=name==='film'?u:-1;
        const [px,py]=Apt.tvFocus(life,.14,cue);
        const [tx,ty]=Apt.tvFocus(life,.37,cue);
        // Screen right points to the viewer's right, her local negative X.
        m.eyeX-=active*(px-284)*.00027;
        m.eyeY+=active*(py-177)*.00028;
        m.yaw-=active*(tx-284)*.00073;
        m.nod+=active*(ty-177)*.00046;
        if(life.programme!=='plane'){
          // Ease the face back to neutral if she looks away mid-shot.
          const watching=active*(name?1-wave(u,0,.72,duration[name]-.72,duration[name]):1);
          const beat=(a,b,c,d)=>watching*wave(life.airTime,a,b,c,d);
          if(life.programme==='lantern'){
            const light=beat(3.94,4.58,5.82,7.51)+beat(37.4,38.38,40.23,43.52);
            const whale=beat(40.52,42.33,45.34,47.24),bye=beat(47.51,49.42,51.72,53.92);
            m.alert+=.29*light+.456*whale;
            m.nod-=.052*light+.089*whale;
            m.gasp+=.093*whale;
            m.smile+=.385*whale+.562*bye;
            m.joy+=.261*bye;m.tilt+=.053*bye;
          }else if(life.programme==='orbit'){
            const attention=beat(10.86,12.36,19.72,22.47)+beat(31.33,33.8,37.86,39.17);
            const impact=beat(13.96,14.11,14.19,14.45)+beat(19.94,20.11,20.16,20.52);
            const relief=beat(39.64,40.85,43.86,46.23);
            m.bend+=.055*attention-.037*impact;
            m.nod-=.056*impact;m.lids+=.09*attention+.55*impact;
            m.smile+=.36*relief-.075*attention;
            m.joy+=.142*relief;m.tilt-=.039*relief;
          }else if(life.programme==='quintet'){
            const groove=beat(9.59,11.38,38.69,40.6),bow=beat(40.3,41.62,42.49,43.68);
            m.nod+=groove*.016*cos(2*PI*(life.airTime-.15))+.023*bow;
            m.smile+=.178*groove+.354*bow;
          }else if(life.programme==='pond'){
            const sneeze=beat(13.12,13.36,13.51,13.99),joke=beat(19.6,22.15,32.78,37.3);
            m.lids+=.52*sneeze;m.alert+=.18*beat(15.71,16.37,17.32,18.73);
            m.smile+=.51*joke;m.joy+=.275*joke;
            m.bend+=.012*joke*sin(10.7*life.airTime);
          }else if(life.programme==='azure'){
            const blink=beat(32.41,33.55,34.41,35.84),together=beat(41.57,42.83,47.21,51.4);
            m.alert+=.27*blink;m.nod-=.027*blink;m.tilt+=.048*together;
            m.smile+=.393*together;
          }else if(life.programme==='rink'){
            const slip=beat(13.07,13.69,15.56,17.94),jump=beat(28.11,29.19,30.17,31.46);
            m.alert+=.314*slip+.182*jump;m.bend+=.036*slip;m.nod-=.047*jump;
            m.smile+=.328*beat(30.93,32.52,41.32,43.69);
          }else if(life.programme==='crossing'){
            const brace=beat(18.06,20.22,33.75,35.4),blast=beat(34.89,35.26,35.5,36.42);
            m.bend+=.041*brace-.036*blast;m.lids+=.36*blast;
            m.alert+=.21*brace;m.smile+=.18*beat(42.1,43.7,46.12,47.81);
          }else if(life.programme==='wool'){
            const hat=beat(23.63,26.78,34.32,36.75);
            m.tilt-=.049*hat;m.smile+=.361*hat;m.joy+=.15*hat;
          }else if(life.programme==='rewind'){
            const fall=beat(9.43,10.82,15.71,19.38),save=beat(32.21,33.51,35.47,37.72);
            m.alert+=.412*fall+.218*save;m.bend+=.043*(fall+save);
            m.smile+=.254*beat(37.61,39.13,47.72,49.87);
          }
        }
      }else if(playing&&game.active){
        const input=Apt.jumpTime(game);
        const ready=game.over?0:wave(input,-.89,-.22,.064,.43);
        const miss=game.over?wave(life.overAge,0,.39,.76,1.35):0;
        const clear=life.scoredAt==null?0:t-life.scoredAt;
        const pleased=game.score&&game.score%life.cheerEvery===1?
          wave(clear,0,.28,.72,1.41):0;
        const tension=active*(ready-.57*pleased);
        m.bend+=.035*tension;
        m.nod+=.027*tension+.091*miss*active-.032*pleased*active;
        m.tilt-=.055*active*miss;
        m.gripY+=.008*tension;
        // Release fixation before the next gate wraps onto the display.
        const following=wave(input,-1.23,-.72,.15,.67);
        m.eyeX+=active*following*clamp(.032*input,-.026,.018);
        m.eyeY-=active*.018*game.height/62;
        m.lids+=.069*active*ready;
        m.alert=active*(.185*ready+.186*pleased);
        m.pout=active*(.263*ready+.611*miss);
        m.smile+=.515*active*pleased;
        m.open=.113*active*pleased;
        m.joy=.102*active*pleased;
        m.lift=.011*tension-.012*active*miss;
        m.focus=ready;m.won=pleased;m.miss=miss;
      }else if(pose==='snack'){
        const {chew,t}=Apt.snackTime(life);
        m.lids+=.219*chew;m.smile+=.261*chew;
        m.joy=.57*wave(t,6.08,6.49,6.65,7.31);
        m.eyeY+=.015*wave(t,1.21,1.74,4.86,5.24);
      }else if(pose==='tea'||pose==='coffee'){
        const {sip,blow,drink,seek,u}=Apt.hotCup(life);
        const after=wave(u,6.48,7.32,8.19,9.38)*active;
        m.smile+=.287*after+.116*active;
        m.pout+=.76*blow;m.lids+=.53*after;
        m.eyeY+=.024*seek;
        m.nod+=.049*after;
        m.tilt*=1-sip;
        m.lift+=.007*drink;
      }else if(pose==='meal'){
        const a=Apt.mealCycle(phase==='finish'?life.gestureStart:age);
        const savor=wave(a,4.36,4.72,5.22,5.91)*active;
        m.lids+=.207*savor;m.joy=.61*savor;
        m.smile+=.365*savor;
        m.eyeY+=.019*(1-wave(a,2.8,4.22,5.1,6.89));
      }else if(pose==='soda'){
        const a=(age+1.65)%17.7;
        const sigh=wave(a,7.39,7.82,8.12,8.95)*active;
        m.open=.15*sigh;
        m.nod=-.075*sigh;m.lids+=.51*sigh;
        m.smile+=.378*active*wave(a,8.12,8.84,9.36,10.46);
      }
    }

    if(name==='message'){
      // Read, register the surprise, then smile down at the phone.
      const notice=push(.03,.24,.51,.99);
      const smile=push(.57,1.34,2.71,4.34);
      const delight=push(1.07,1.45,1.85,2.53);
      m.smile+=.82*smile;
      m.joy+=.96*delight;
      m.open+=.122*delight;
      m.alert+=.59*notice;m.gasp+=.227*notice;
      m.nod+=.065*notice-.083*smile+.046*push(1.26,1.61,1.74,2.23);
      m.tilt+=.126*smile;
      m.bend-=.071*smile;
      m.lift+=.017*delight;
      m.gripY+=.013*notice-.031*smile;
      m.gripZ-=.014*smile;
      m.gripRoll+=.06*smile;
    }else if(name==='film'){
      // The plane swoops, then levels off. Two unequal chuckles are led
      // by a lifted chin, with the shoulders falling last.
      const notice=push(.2,.39,.62,1.11);
      const laugh=push(.64,1.28,2.53,4.47);
      const first=push(1.03,1.39,1.6,2.03);
      const second=push(1.68,1.98,2.11,2.63);
      const beat=first+.69*second;
      m.smile+=.826*laugh;
      m.joy+=.49*laugh+.53*beat;
      m.gasp+=.171*notice;m.alert+=.358*notice;
      m.open+=.12*laugh+.193*beat;
      m.nod-=.144*laugh-.066*beat;
      m.tilt-=.079*laugh;
      m.bend-=.091*laugh-.042*beat;
      m.lift+=.017*beat+.012*push(1.11,1.51,2.28,3.03);
    }else if(name==='distance'||name==='look'){
      // Eyes leave the nearby object first. The neck, shoulders and book
      // follow. Start the return with the eyes before resuming the line.
      const read=name==='distance',sill=scene.spot==='guest';
      const a=read?1:.83,sign=sill?1:-1;
      const look=push(.19,1.56,4.22*a,5.91*a);
      m.away=wave(u,.02,.336,4.03*a,5.1*a)*active;
      m.eyeX+=sign*.041*(m.away-look);
      m.eyeY-=.034*(m.away-look);
      m.yaw+=sign*(read?(sill?1.306:.617):.424)*look;
      m.turn+=sign*(read&&sill?.386:.221)*look;
      m.nod-=(read?(sill?.302:.592):.159)*look;
      m.tilt-=.083*sign*look;
      m.bend-=.049*look;
      m.gripY-=.064*look;
      m.gripZ-=.028*look;
      m.gripRoll+=.065*look;
      m.smile+=.34*push(1.61,2.78,4.06*a,5.59*a);
      m.blink=Math.max(m.blink,push(.125,.218,.277,.497),push(4.15*a,4.15*a+.09,4.15*a+.152,4.15*a+.344));
    }else if(name==='hair'||name==='rub'||name==='yawn'){
      const hair=name==='hair',rub=name==='rub';
      const hand=hair?push(.28,1.48,2.56,4.09):rub?push(.28,1.48,2.69,4.23):push(.34,1.55,3.63,5.16);
      const hold=hair?push(1.41,1.66,2.38,2.66):rub?push(1.44,1.65,2.5,2.76):push(1.48,1.76,3.4,3.74);
      const sleepy=push(.09,1.23,rub?2.63:3.31,rub?3.73:4.56);
      const breathIn=push(.37,1.76,2.58,4.29);
      const eff=hair?push(.12,1.32,2.56,3.76):sleepy;
      m.nod+=(hair?.076:rub?.163:.144)*eff;
      m.tilt+=(hair?-.132:rub?.158:.096)*eff;
      m.yaw+=(hair?-.208:rub?.137:.19)*eff;
      m.bend+=(hair?-.032:rub?.091:.067)*eff;
      m.lift+=hair?.006*eff:.02*breathIn;
      if(hair){
        m.lids+=.17*eff;m.smile+=.28*push(1.6,2.76,3.18,4.45);
        m.blink=Math.max(m.blink,push(1.58,1.69,1.85,2.17));
      }else{
        m.lids+=1.18*sleepy;
        m.pout+=rub?.235*sleepy:0;
        if(!rub){
          m.smile*=1-sleepy;
          m.gasp+=.576*hold;
          m.open+=.167*breathIn;
          m.nod-=.248*breathIn;
        }
      }
      const strength=waking?1:pick.strength;
      m.touch={name,hand:clamp(hand/strength),hold:hold/strength,u};
    }else if(name==='settle'||name==='doze'){
      const a=push(.08,1.95,4.9,7.36);
      const exhale=push(.74,2.23,2.56,4.78);
      m.lids+=push(.41,1.84,3.34,4.66)*1.26;
      m.nod+=(name==='doze'?.202:-.139)*a;
      m.tilt+=.176*a;
      m.lean+=.087*a;m.bend-=.072*a;
      m.smile+=.245*a;
      m.open+=.092*exhale;
      m.lift+=.022*exhale;
    }else if(name==='consider'){
      const a=push(.39,1.53,2.42,4.07);
      m.tilt+=.147*a;
      m.nod+=.025*a;
      m.gripY+=.018*a;m.gripRoll+=.077*a;
      m.alert+=.194*a;m.pout+=.301*a;
      m.smile+=.326*push(2.46,3.34,3.87,5.22);
    }else if(name==='shift'){
      const a=push(.07,1.48,4.78,7.31);
      const shoulder=push(.28,1.31,1.89,3.53);
      m.lean+=.094*a;m.tilt-=.051*a;
      m.bend+=.107*shoulder-.047*a;
      m.gripY+=.022*shoulder-.015*a;
      m.gripZ+=.008*a;
      m.turn-=.081*a;
      m.lift+=.018*shoulder;
      if(!seat)m.weight-=.021*a;
      else if(scene.spot==='sofa'&&!lying&&!scene.curl){
        m.scoot=a;
        m.lean-=.193*a;
        m.tilt+=.117*a;
        m.adjust=push(.11,.93,1.33,2.51);
        m.foot=Math.max(m.foot,shoulder);
      }
    }
    if(steady&&scene.pillow){
      const {look,hug,rest,adjust}=Apt.hugAt(life,m);
      m.lids+=.16*look*life.weight+.53*hug+.119*adjust;
      m.smile+=.183*hug+.082*rest+.062*adjust;
    }
    if(steady&&pose==='listen'){
      const {wear,hold,t:elapsed}=Apt.headsetAt(life);
      const relax=wear*(1-hold)*active,beat=9.41*age+.31*sin(.46*age);
      const drift=.55+.45*cos(.37*age);
      m.yaw+=.126*relax*sin(age*.76);
      m.tilt+=.084*relax*sin(beat*.25);
      m.nod+=relax*(.044*cos(beat)+.023*sin(beat*.5))*drift+.238*hold*(1-.68*wear);
      m.bend+=.031*cos(beat-.91)*relax*drift+.077*hold;
      m.lean+=.047*sin(beat*.25-.56)*relax;
      m.smile+=.245*relax;
      m.lids+=relax*wave(age%18.9,5.9,7.82,10.77,12.39);
      m.lids+=.77*wave(elapsed,2,2.51,3.17,3.75);
    }
    if(steady&&(pose==='study'||pose==='work')){
      const {think}=pose==='work'?Apt.laptopInput(age):Apt.study(age);
      m.tilt+=.038*think;m.smile+=.22*think;
      m.eyeY-=.012*think;m.lids+=.057*active;
    }
    if(waking){
      const r=wave(life.age,0,.72,3.64,5.32);
      m.lids+=.389*r;
      m.nod+=.132*r;
    }
    if(lying&&!waking){
      const support=prone?.45:side?.26:.41;
      m.yaw*=support;m.tilt*=support;m.nod*=support;
      m.bend*=.27;m.lean*=.13;m.turn*=.23;m.lift*=.35;
      m.gripZ*=.27;m.gripY*=.22;m.gripRoll*=.32;
    }
    if(scene.curl||pose==='floor'){m.lean*=.66;m.bend*=.49}
    if(steady&&scene.snapshot)Apt.snapshotMoment(life,m,age);
    Apt.memoryMoment?.(hero,m);
    return m;
  };

  // Contact actions own the mouth and lids. A smiling blink and a normal
  // blink share a single closure budget so the eyelids never pass through.
  Apt.faceWeights=(m,life,lids,extra)=>{
    const closed=clamp(Math.max(m.blink,m.asleep,life.eyes||0,m.lids+m.joy));
    const joy=Math.min(closed,m.joy*(1-m.asleep));
    const free=1-Math.max(m.asleep,life.eyes||0);
    const gasp=clamp(m.gasp)*free;
    const pout=clamp(m.pout+(life.lipPress||0))*free;
    lids[0]=closed-joy;lids[1]=joy;
    lids[2]=clamp(m.smile)*(1-.82*pout)*(1-.74*gasp)*(1-(life.lipEase||0));
    lids[3]=clamp(life.mouth||m.open,0,1-gasp);
    extra[0]=clamp(m.alert)*(1-closed);
    extra[1]=pout;extra[2]=gasp;
  };
})();
