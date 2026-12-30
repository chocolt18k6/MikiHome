'use strict';
// Layer a household action on the captured walk / seated transfer. Coordinates
// below are in metres relative to the posed pelvis, +Z forward, +X her left.
Apt.homeRig=(order,slot)=>{
  const {PI,cos,sin,clamp,mix,rotation:yaw,pitch,times,transform,unit,dot,cross,add,sub,mul}=Apt;
  const {id,bind,off,ease,lerp,transpose,spin,bank,angles,blend,align,root,hips,spine,chest,top,neck,head,limbs,basis}=Apt.rigSpace(order,slot);
  // The dish is fixed in the room. The utensil is already on it as she
  // sits down, and shares the same contact point when she lets go.
  const restTip=(id,drop)=>[-.038,.001*Apt.dishes[id].rest-drop,-.073];
  const spoonAtRest=(id,drop)=>{
    const facing=yaw(Math.atan2(.77,.635));
    const r=times(facing,angles(1.464,Apt.restAngle(id,drop)));
    const pos=add(Apt.plate,transform(facing,restTip(id,drop),0));
    r.set(sub(pos,transform(r,[0,0,.085],0)),12);
    return r;
  };
  const devices=Apt.deviceHands({off,basis,align,transpose});
  const reading=Apt.readingHands({off,basis,align});
  const pullRing=Apt.pullRing({off,basis,align});
  const wrists=Apt.wristRig({limbs,bind,off,spin,align,blend,transpose});
  const touch=Apt.touchRig({bind,limbs,head,basis,transpose,align,blend,spin,off});
  const memoryWave=Apt.memoryWaveRig?.({bind,limbs,head,basis,transpose,align,blend,spin,off});
  const fingerBones=new Set(limbs.flatMap(l=>[...l.thumbs,...l.tips.flat()]));
  const eyes=['Eye.L','Eye.R'].map(id);
  const [temple,tip,veil]=['Temple.L','TempleTip.L','Veil.L'].map(id);
  const plait=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'].map(id);
  const strands=new Map(plait.slice(0,-1).map((bone,i)=>[bone,{j:i,v:off(bone,plait[i+1])}]));
  return (frame,hero)=>{
    const {life,seat}=hero,{scene,seconds:t,carry,sip}=life;
    const moment=life.moment=Apt.sampleMoments(hero);
    const age=life.age+life.gestureStart;
    const photo=scene.snapshot?Apt.snapshotPose(life,age):null;
    const laptop=scene.pose==='work',study=scene.pose==='study'||laptop,pose=photo?'phone':study?'pc':scene.pose;
    const {prop,curl}=scene,remote=life.phase==='remote',handle=life.handle;
    const waking=life.phase==='wake';
    const side=scene.side&&!remote,prone=scene.prone,lying=scene.lying&&!remote&&!waking;
    life.props.length=0;
    life.hugging=false;
    life.controls=null;
    life.mouth=0;life.eyes=0;life.jawDrop=0;life.jawShift=0;
    life.lipPress=life.lipEase=0;
    const hugging=scene.pillow&&!remote?Apt.hugAt(life):null;
    const snack=pose==='snack'?Apt.snackTime(life):null;
    const hot=pose==='coffee'||pose==='tea'?Apt.hotCup(life):null;
    const taking=life.phase==='take',drink=pose==='soda';
    const tab=Apt.sodaOpening(life),opening=tab?.hold||0;
    const passive=waking||pose==='sleep'&&!side||pose==='view'&&seat;
    const settle=scene.snapshot&&!photo?ease((age-16.8)/1.25):1;
    const k=waking||life.phase==='goodnight'?1:handle||(remote?life.remote:life.weight*(photo?.amount??settle));
    const grip=drink||hot?.coffee?Math.max(carry,k):k;
    const portion=pose==='meal'?Apt.mealPortion(life):null;
    if(portion&&seat?.down>.62&&k<.0001)life.props.push({id:'spoon',model:spoonAtRest(life.dish,portion.rest)});
    if((k<.0001&&grip<.0001)||pose==='walk'||pose==='private'||pose==='out'&&!handle&&!life.transfer)return wrists(frame,hero);
    const sofa=scene.spot==='sofa',sill=scene.spot==='guest';
    const w=side?(sofa?-1:1):0;
    const fullRoll=prone?-PI:w*1.542;
    // The hips follow the shoulders. Keep a small vertical arc as the
    // body's load travels from the back across the flank to the abdomen.
    const turn=fullRoll*(k-.068*sin(PI*k));
    const roll=bank(turn);
    const before=frame.slice(),old=i=>before.subarray(i,i+16),mat=i=>frame.subarray(i,i+16);
    const hip=transform(old(hips),bind.get(hips));
    hip[1]+=(side?.029:prone?-.009:0)*k+.033*Math.abs(sin(turn))*(1-k);
    if(seat)seat.hipHeight=hip[1];
    const targets=new Map(),arms=new Map(),delta=new Map(),grips=new Map();
    const set=(i,m,a=k)=>targets.set(i,[m,a]);
    // Distribute a change of posture through the spine. The grip and
    // shoulder solvers below see the resulting pose, not the old one.
    const upper=(bone,rot,amount=k)=>{
      const {turn,bend,lean,yaw,nod,tilt}=moment;
      const torso=bone===spine?.34:bone===chest?.69:bone===top?1:0;
      if(torso)rot=times(rot,angles(turn*torso,bend*torso,lean*torso));
      if(bone===neck||bone===head){
        const a=bone===neck?.49:1;
        rot=times(rot,angles(yaw*a+turn*(1-a),nod*a+bend*(1-a),tilt*a+lean*(1-a)));
        if(moment.ack){
          // The fixed bearing is absolute in actor space. This also lets
          // the head leave a window view without adding two large turns.
          const {look,yaw:pan,pitch:incline,tilt:bank}=moment.ack;
          const q=bone===head?1:.58;
          rot=blend(rot,angles(pan*q,incline*q,bank*q),look);
        }
      }
      set(bone,times(roll,rot),amount);
    };
    const arm=(sign,point,dir,pole,twist=0,curl=0,amount=k)=>arms.set(sign,{point,dir,pole,twist,curl,amount});
    const breath=moment.breath,glance=.31*sin(.41*t)+.18*sin(.19*t+1.9);

    const leaf=moment.clock%16.2;
    const sheet=ease((leaf-12.4)/1.86);
    const turnPage=pose==='read'?sin(PI*sheet):0;
    const cup=pose==='meal'?Apt.mealCup(life):null;
    const mealCycle=Apt.mealCycle(life.phase==='finish'?life.gestureStart:age);
    const liftSpoon=ease((mealCycle-2.6)/1.68)*(1-ease((mealCycle-4.99)/1.87));
    const tucked=(sill||curl||pose==='floor')&&!lying;
    const reaching=pose==='fridge'||taking;
    const closing=life.phase==='finish';
    const inside=reaching?(closing?1-ease((life.age-.854)/.899):
      ease((age-2.11)/1.04)*(taking?1-ease((age-3.54)/1.045):1)):0;
    const checkAt=(closing?life.gestureStart:age)%12.24;
    const inspect=pose==='fridge'?ease((checkAt-3.51)/1.36)*(1-ease((checkAt-7.63)/1.61))*
      (closing?1-ease(life.age/.843):1):0;
    const pull=1-ease(life.fridge/.39);
    const lean=.42*pull+inside*(.673-.378*inspect);
    function localPoint(x,y,z){
      return sub(transform(yaw(-hero.yaw),[x-hero.x,y,z-hero.z]),hip);
    }
    const hold=pose==='read'||pose==='play'||pose==='phone'||pose==='pad';
    const stretch=['reach','sway','shoulder'].includes(pose);
    const stretchCycle=ease(.5+.5*cos((age-5)*.531));
    const stretchSide=sin((age-1.8)*.423);
    // One arm crosses the chest at a time. The other hand follows it
    // underneath the elbow, releases first and clears the centre line.
    const stretchArm=(s,assist=false)=>{
      const phase=(age+(s>0?0:7.24))%14.48;
      const delay=assist?.51:0;
      return ease((phase-.54-delay)/1.86)*(1-ease((phase-4.82+delay)/1.76));
    };
    const lead=stretchArm(1)-stretchArm(-1);
    const overhead=pose==='reach'||pose==='sway';
    const extension=s=>pose==='sway'?.582-.413*s*stretchSide:stretchCycle;

    // Shift weight from the ankles, keeping the soles on their original
    // marks. Reconstruct both knees in the leg's existing bend plane.
    function balance(offset){
      for(let i=0;i<3;i++)hip[i]+=offset[i];
      for(const {thigh,shin,foot,side:s} of limbs){
        const from=i=>transform(old(i),bind.get(i));
        const start=from(thigh),mid=from(shin),end=from(foot);
        const base=sub(mid,start),calf=sub(end,mid);
        const u=Math.hypot(...base),v=Math.hypot(...calf);
        const toward=sub(end,add(start,offset)),n=unit(toward);
        const length=clamp(Math.hypot(...toward),Math.abs(u-v)+.001,u+v-.00005);
        const a=(u*u-v*v+length*length)/(2*length);
        const oldAxis=unit(sub(end,start));
        const knee=sub(base,mul(oldAxis,dot(oldAxis,base)));
        const guide=add(knee,mul([s*.17,0,1],.26*Math.hypot(...offset)));
        const out=unit(sub(guide,mul(n,dot(guide,n))));
        const up=add(mul(n,a),mul(out,Math.sqrt(Math.max(0,u*u-a*a))));
        const low=sub(mul(n,length),up);
        set(thigh,times(align(base,up),old(thigh)),1);
        set(shin,times(align(calf,low),old(shin)),1);
        set(foot,old(foot),1);
      }
    }
    if(reaching&&inside>0){
      const shift=inside*(1-.73*inspect);
      balance(mul([-.011,-.023,.094],shift));
    }else if(stretch){
      const shift=pose==='sway'?stretchSide:pose==='shoulder'?lead*.68:0;
      const relax=pose==='reach'?1-stretchCycle:Math.abs(shift);
      balance(mul([-.038*shift,-.006*relax,.009*relax],k));
    }else if(moment.weight){
      balance([moment.weight,-.002*Math.abs(moment.weight)/.04,.004*moment.weight/.04]);
    }else if(moment.scoot){
      // Both ankles remain on the carpet as weight shifts across the seat.
      balance(mul([.032,-.003,-.012],moment.scoot));
    }
    if(moment.foot){
      const {foot}=limbs[0];
      // Rock gently from the heel, with the knee and ankle still planted.
      set(foot,times(old(foot),pitch(-.105*moment.foot)));
    }

    function operate(s,r,point,pole){
      const grip=devices.target(life.controls,s);
      const origin=grip.origin?localPoint(...grip.origin):null;
      const wrist=origin?add(origin,grip.wrist):point(grip.wrist);
      const dir=transform(r,grip.dir,0);
      grips.set(s,{...grip,r,input:life.controls});
      arm(s,wrist,dir,pole,0,0);
    }

    // Spine, shoulders and gaze. Looking at the window uses the existing
    // tucked pose. A book or handheld device brings the gaze back inside.
    if(passive){
      // Keep the original tuck against the bolster and the sleeping pose.
      for(const bone of [spine,chest,top,neck,head])upper(bone,old(bone));
    }else if(handle){
      const extension=life.entry;
      upper(spine,angles(-.121,.163));
      upper(chest,angles(-.18,.211+.114*extension));
      upper(top,angles(-.285,.247+.123*extension));
      upper(neck,angles(-.39,.187));
      upper(head,angles(-.394,.268));
      const theta=extension*1.436;
      const x=.082-.886*cos(theta)-.102*sin(theta)-hero.x;
      const z=4.759+.886*sin(theta)-.102*cos(theta)-hero.z;
      arm(-1,[x+.031,.226,Math.min(.463,z-.062)],[-.354,.105,1],[-.73,-.54,-.3],-.33,.71);
    }else if(pose==='pc'){
      const pressure=ease((k-.92)/.08),inputTime=closing?life.gestureStart:age;
      life.controls=laptop?Apt.laptopInput(inputTime,pressure):study?Apt.study(inputTime,pressure,closing,scene.chat,life.plan?.seed):
        Apt.deviceInput('pc',age,pressure,hero.game);
      if(laptop&&moment.ack){
        const rest=1-moment.ack.look;
        life.controls.press=life.controls.press.map(d=>d*rest);
      }
      const {think=0,scan=0,rest=0,check=0}=life.controls;
      const away=rest*.435+check*.402;
      const keys=study?life.controls.glance:ease((age%13.5-10.12)/.56)*(1-ease((age%13.5-11.44)/.79));
      upper(spine,pitch(.121-.047*think));
      upper(chest,pitch(.171+.008*breath-.081*think));
      upper(top,angles(.016*glance+.056*scan+.19*away,.195+.014*breath-.102*think));
      upper(neck,angles(.049*glance+.107*scan+.54*away,.095+.166*keys-.14*think+(laptop?.107:0)));
      upper(head,angles(.116*glance+.201*scan-(laptop?0:study?.113:0)+away,
        .034+.313*keys+.019*breath-.186*think+(laptop?.231+.159*check-.11*rest:0),-.022*glance+.1*think));
      operate(-1,yaw(0),null,[-.81,-.87,-.63]);
      operate(1,yaw(0),null,[.54,-.82,-.71]);
    }else if(snack){
      const nod=.031+.533*snack.watch+.114*snack.lift;
      const turn=-.266*(1-snack.watch)*(1-snack.lift);
      upper(spine,angles(.16*turn,.031+.055*snack.watch));
      upper(chest,angles(.32*turn,.036+.063*snack.watch));
      upper(top,angles(.44*turn,.055+.079*snack.watch));
      upper(neck,angles(.69*turn,nod*.64));
      upper(head,angles(turn,nod+.018*breath,-.034*snack.chew));
    }else if(hot){
      const {coffee,returning,pouring,seek,sip:raise,drink:tip,grasp,riseCup,press}=hot;
      if(pouring||returning){
        const forward=.105+.125*press+.289*grasp*(1-riseCup);
        const turn=press*-.13+.178*(1-press);
        upper(spine,angles(turn*.32,forward*.54));
        upper(chest,angles(turn*.56,forward*.79));
        upper(top,angles(turn,forward));
        upper(neck,angles(turn*.83,.193+.146*(1-press)));
        upper(head,angles(turn+.022*glance,.512-.264*press+.017*breath));
      }else{
        const look=(coffee?.08:.83)*(1-seek)+.04*glance*(1-raise);
        const bend=(coffee?.012:-.124)+.038*seek-.07*tip;
        const nod=-.061+.217*seek-.204*raise-.211*tip;
        upper(spine,angles(.136*look,bend*.58));
        upper(chest,angles(.242*look,bend*.84));
        upper(top,angles(.367*look,bend+.01*breath));
        upper(neck,angles(.64*look,nod*.61));
        upper(head,angles(look,nod+.014*breath,.026*glance));
      }
    }else if(pose==='listen'){
      upper(spine,pitch(-.069));
      upper(chest,pitch(-.116));
      upper(top,angles(0,-.131+.012*breath));
      upper(neck,angles(.032*glance,-.091));
      upper(head,angles(.155*glance,-.061+.019*breath,.022*glance));
    }else if(lying){
      let bend=-1.413,chin=-1.242,headAngle=-.108;
      if(prone){
        bend=-2.074-.024*breath;
        chin=(prop==='book'?-2.699:-2.603)+.022*glance;headAngle=-.083+.029*glance;
      }else if(side){
        bend=pose==='sleep'?-1.373:-1.545;
        chin=pose==='sleep'?-1.277:pose==='phone'?-1.011:-1.062+.043*glance;
        headAngle=w*(pose==='sleep'?.117:pose==='phone'?.109:.194);
      }else if(pose==='phone'){
        bend=-1.344;chin=-1.006+.019*glance;headAngle=.024;
      }
      const lead=(side||prone)?fullRoll*.091*sin(PI*k):0;
      const curve=(a,v)=>{
        // Keep the underside shoulder grounded and arch the neck slightly
        // towards the pillow. Only the ribcage leads the pelvis in the roll.
        const arc=side?-w*.163*v:0;
        return times(bank(lead*v),times(yaw(arc),pitch(a)));
      };
      upper(spine,curve(mix(-PI/2,bend,.46),.18));
      upper(chest,curve(mix(-PI/2,bend,.78),.34));
      upper(top,curve(bend+.009*breath,.52));
      upper(neck,times(curve(mix(bend,chin,.56),.92),yaw(headAngle*.43)));
      upper(head,times(curve(chin,1),yaw(headAngle)));
      // In side rest the upper knee comes forward, the other leg stays
      // straighter. While lying prone the calves rise in alternating arcs.
      if(side||prone)for(const {side:s,thigh,shin,foot} of limbs){
        const upperLeg=w===s;
        const lift=prone?.64+.39*(.5+.5*sin(.844*t+s*1.39))+.14*sin(1.06*t+s):0;
        const a=prone?.118+.008*breath:upperLeg?.662:.269;
        const b=prone?-lift:upperLeg?-.598:-.337;
        upper(thigh,align(off(thigh,shin),[s*(upperLeg?-.238:prone?.011:.025),sin(a),cos(a)]));
        // Outside ankle rests on the throw. Carry the extra thickness
        // in the shin direction so the padded surface never flattens a shoe.
        const lower=upperLeg?.014:prone?.032:sill?-.063:-.043;
        upper(shin,align(off(shin,foot),[s*lower,sin(b),cos(b)]));
        upper(foot,times(yaw(.107*s+.023*glance),pitch(prone?-1.137+lift+.08*sin(.84*t+s):-1.048)));
      }
    }else if(stretch){
      const bend=pose==='sway'?-.267*stretchSide:pose==='reach'?.038*sin(.47*age):.012*glance;
      const stretchUp=pose==='shoulder'?0:pose==='sway'?.34+.25*Math.abs(stretchSide):stretchCycle;
      const shoulder=pose==='shoulder'?lead:0;
      const swivel=.049*glance-.139*shoulder;
      upper(spine,angles(swivel*.38,-.05*stretchUp,bend*.4));
      upper(chest,angles(swivel*.78,-.081*stretchUp,bend*.73));
      upper(top,angles(swivel,-.125*stretchUp,bend+.036*shoulder));
      upper(neck,angles(.101*glance+.057*shoulder,-.169*stretchUp,bend*1.056));
      upper(head,angles(.165*glance+.237*shoulder,pose==='shoulder'?.095+.062*Math.abs(lead):
        -.24*stretchUp+.031*breath,1.156*bend-.062*shoulder));
      life.eyes=k*stretchUp**3*.93;
    }else if(opening>0){
      upper(spine,angles(.022,.043),opening);
      upper(chest,angles(.048,.092),opening);
      upper(top,angles(.086,.118),opening);
      upper(neck,angles(.112,.295),opening);
      upper(head,angles(.127,.465+.029*breath),opening);
    }else if(hugging){
      const {turn,bend,bank,reach,look,watch,rest,hug,adjust,shift,slouch,cant}=hugging;
      const gaze=mix(-.477+.082*glance,-1.039+.603*watch,look);
      const nod=-.041+.726*look+.137*watch*(1-rest)+.021*breath+.079*hug;
      const settle=angles(0,slouch,cant);
      upper(spine,times(settle,angles(turn*.24,bend*.47,bank*.62)));
      upper(chest,times(settle,angles(turn*.68,bend*.83,bank*.916)));
      upper(top,times(settle,angles(turn,bend,bank)));
      upper(neck,angles(gaze*.626,nod*.638+slouch*.48,.63*bank+cant*.78));
      upper(head,angles(gaze,nod+.073*adjust+.067*hug,.19*reach+.066+.078*adjust-.038*glance-.4*shift+.69*cant));
    }else if(!drink||taking||sip>.001){
      const watch=pose==='watch'||pose==='pad',desk=scene.spot==='desk';
      const headY=photo?photo.yaw:reaching?-.153-.245*life.fridge*(1-inside):desk?.018:watch?-.463:pose==='floor'?.11:pose==='view'?.059:
        pose==='meal'?.013:hold?(tucked?-.286:-.105):reaching?-.14:0;
      const bend=pose==='meal'?.204+.065*liftSpoon:reaching?lean:drink?-.09*sip:
        watch?-.11:pose==='floor'?.043:pose==='view'?-.047:tucked?-.116:seat?.129:.008;
      const nod=photo?photo.nod:pose==='meal'?.55-.264*liftSpoon:drink&&!taking?-.31*sip:
        watch?-.052:reaching?.223+.307*inspect+.048*sin(t*1.06):pose==='view'||pose==='floor'?-.063+.065*glance:
        pose==='phone'?(tucked?.274:.511):tucked?.249:.574;
      const bias=photo?.007:hold||pose==='meal'?.038:.157;
      const a=drink&&!taking?sip:k;
      upper(spine,angles(headY*.17,bend*.56),a);
      upper(chest,angles(headY*.36,bend*.82),a);
      upper(top,angles(headY*.53,bend+.012*breath,-.02*glance),a);
      const look=headY+.248*(cup?.look||0);
      upper(neck,angles(look*.77,nod*.64),a);
      upper(head,angles(look+bias*glance,nod+.026*breath+.026*turnPage,-.041*glance),a);
    }

    // Prop origin and grip points are solved together. Device local -Z is
    // the lit display, +Y points to the top edge. Hands follow it through
    // swipes, page turns, lifts to the mouth and button presses.
    function headFrame(){
      // Reconstruct the head before solving the arm so the rim stays at
      // the moving lower lip, including the neck tilt while swallowing.
      let p=[0,0,0],r=old(hips),parent=hips;
      for(const i of [spine,chest,top,neck,head]){
        p=add(p,transform(r,off(parent,i),0));
        const next=targets.get(i);
        r=next?blend(old(i),...next):old(i);
        parent=i;
      }
      return {axis:r,point:q=>add(p,transform(r,sub(q,bind.get(head)),0))};
    }
    const mouth=()=>headFrame().point([0,1.357,.098]);
    function item(name,origin,orientation,amount=grip,curl=0){
      const m=[...orientation];
      const scale=ease((amount-.271)/.349);
      if(scale>.002){
        for(let i=0;i<12;i++)m[i]*=scale;
        const center=add(hip,origin);
        for(let i=0;i<3;i++)m[12+i]=center[i];
        life.props.push({id:name,curl,model:times(yaw(hero.yaw,hero.x,hero.z),m)});
      }
      return v=>add(origin,transform(orientation,v,0));
    }
    if(scene.chore&&life.task){
      Apt.tidyHands({life,hero,hip,upper,spine,chest,top,neck,head,headFrame,arm,arms,grips,basis,angles,blend,localPoint,item,balance});
    }else if(life.transfer&&Apt.transferHands){
      Apt.transferHands({life,hero,k,arm,arms,grips,angles,blend,lerp,localPoint,item,
        basis,limbs,reading,moment,upper,spine,chest,top,neck,head,old,hip,bind,off,targets,balance});
    }else if(laptop){
      const headPose=headFrame();
      item('earbuds',headPose.point([0,1.39,.003]),headPose.axis);
    }else if(passive){
      // Arms rest where the seated / lying solver put them.
    }else if(remote){
      const press=ease((age-.776)/.184)*(1-ease((age-1.035)/.231));
      const input={kind:'remote',press};
      const hand=devices.target(input,-1);
      const origin=lerp(curl?[-.174,.339,.143]:[-.149,.156,.184],
        curl?[-.189,.304,.328]:[-.172,.267,.329],k);
      origin[0]-=.039*sin(PI*k);
      origin[1]+=(curl?.066:.031)*sin(PI*k);
      const r=angles(-.418,-.139+.058*press,.074);
      const point=item('remote',origin,r,ease((k-.51)/.397));
      grips.set(-1,{...hand,r,input});
      arm(-1,point(hand.wrist),transform(r,hand.dir,0),[-1,-.654,-.316]);
    }else if(snack){
      Apt.snackHands({life,snack,k,arms,arm,angles,blend,lerp,mouth,item});
    }else if(hot){
      Apt.hotHands({life,hot,arm,arms,item,k,grip,angles,lerp,localPoint,mouth});
    }else if(pose==='listen'||scene.pillow){
      Apt.comfortHands({life,headFrame,item,k,arm,arms,blend,angles,lerp,localPoint,hugging});
    }else if(hold){
      const book=prop==='book',phone=prop==='phone',pad=prop==='pad';
      let center,r;
      const lower=book?.013:pad?-.047:.012;
      if(prone){
        center=[.016,.072+(book?.037:0),-.778+.008*glance];
        r=times(bank(-PI),angles(.071,-2.205+.068*glance));
      }else if(lying){
        const gap=pose==='pad'?.255:side?.307:.351;
        center=transform(bank(fullRoll),[.017,gap,pad?-.223:-.363+.021*glance],0);
        if(side){
          center[1]=pad?.05:.038;
          if(phone)center[2]=-.362+.009*glance;
        }
        r=times(bank(fullRoll),angles(-.097,-1.147+.027*breath,.058*glance));
      }else{
        const h=tucked?.459:phone?.357:book?.309:pad?.267:.304;
        const back=tucked?-.082:-.029;
        const reach=book||pad?(tucked?.284:.361):tucked?.315:seat?.386:.367;
        center=[back+.009*glance,h+lower+.006*breath+(pad&&scene.spot==='desk'?.05:0),reach+.008*breath-(pad?.077:0)];
        r=angles(tucked?-.238:-.088,phone?.368:book?.759:pad?.896:.625,(phone?.066:.022)*glance);
      }
      if(!book){
        // Face the display towards her eyes and keep the wrist close to
        // the line of the forearm as the arm lifts off the lap.
        const tilt=prone?.515:side?(pad?0:.305):lying?.31:tucked?.51:pad?.325:.256;
        r=times(r,pitch(-tilt));
      }
      center[1]+=moment.gripY;
      center[2]+=moment.gripZ;
      r=times(r,bank(moment.gripRoll));
      if(photo){center=photo.point;r=angles(...photo.rotation)}
      const reveal=prone?ease((k-.654)/.346):side?ease((k-.437)/.563):k;
      const active=ease((reveal-.22)/.78);
      const rest=prone?[.016,.081,-.598]:side?[-w*.237,.042,-.289]:
        lying?[0,.155,-.156]:scene.id==='text'?[0,.207,.317]:[0,tucked?.251:.106,.184];
      center=lerp(rest,center,active);
      // Uncurl the fingers and separate the palms before showing a
      // device between them. Reverse the order when releasing it.
      const pickup=book?reveal:prone?ease((k-.812)/.215):side?ease((k-.68)/.26):ease((k-.31)/.42);
      const point=item(prop,center,r,pickup);
      if(book&&sheet>0&&sheet<1){
        const {angle,curl}=Apt.leafShape(sheet);
        item('page',point([0,0,-.013]),times(r,yaw(angle)),reveal,curl);
      }
      if(!book)life.controls=photo?.input||Apt.deviceInput(prop,moment.clock,k,hero.game);
      for(const s of [-1,1]){
        const pole=phone&&lying&&!side?[s*.43,-.71,.86]:lying?prone?[.45*-s,-1,.45]:[s*.86,-.89,.35]:[s*.68,-.85,-.74];
        if(!book){
          operate(s,r,point,pole);
          continue;
        }
        const page=reading(limbs[s>0?1:0],r,point,leaf,sheet);
        arm(s,page.point,page.dir,pole,0,0,k);
        grips.set(s,{page});
      }
    }else if(pose==='meal'){
      // Scoop on the near side of the dish, lift clear of the rim, then
      // bring the far edge of the spoon (not its centre) to the lower lip.
      const a=liftSpoon,arc=sin(PI*a);
      const scoop=ease((mealCycle-1.59)/.99)*(1-ease((mealCycle-6.5)/1.29));
      const dip=sin(PI*ease((mealCycle-1.55)/1.08));
      const dish=localPoint(...Apt.plate);
      const held=closing?ease((k-.92)/.08):ease((age-1.17)/.37);
      const surface=Apt.dishes[life.dish].scoop*.001;
      const high=.042+.81*surface;
      const atPlate=add(dish,lerp(restTip(life.dish,portion.rest),[
        -.038+.035*scoop+(portion.x+.020)*dip,
        mix(high,surface-portion.dip,dip)+.002*breath,
        -.073+.044*scoop+(portion.z+.051)*dip+.004*glance],held));
      const tip=lerp(atPlate,add(mouth(),[-.023,-.008,.02]),a);
      tip[1]+=.033*arc;tip[0]-=.027*arc;
      const swallow=ease((mealCycle-4.33)/.452);
      const chew=ease((mealCycle-4.73)/.36)*(1-ease((mealCycle-7.62)/1.11));
      const open=.405*ease((mealCycle-3.56)/.65)*(1-swallow);
      Apt.biteFace(life,k,open,chew,mealCycle-4.74);
      const r=angles(1.464+.601*a,mix(Apt.restAngle(life.dish,portion.rest),.211,held)+.119*dip-.238*a);
      const shaft=transform(r,[0,0,1],0);
      const point=item('spoon',sub(tip,mul(shaft,.085)),r,1);
      const food=ease((mealCycle-2.024)/.5)*(1-swallow);
      item('bite',point([0,.0022,.087]),r,Math.min(k,food));

      // A spoon rolls between thumb and index finger. The palm rises with
      // the forearm while the bowl stays level and the handle stays pinched.
      // The low rim of a dinner plate makes the resting handle steeper.
      // Roll the pinch around the actual shaft, keeping the knuckles and
      // cuff above the table while the spoon comes to rest.
      const palmRoll=(Apt.dishes[life.dish].flat?.58:.34)*(1-held);
      const dir=transform(spin(shaft,palmRoll),unit([.308+.214*a,.123+.628*a,.934-.49*a]),0);
      const inside=unit(sub(shaft,mul(dir,dot(dir,shaft))));
      const across=unit(sub(cross(dir,inside),mul(inside,.57)));
      const pinch=add(mul(dir,.055),add(mul(across,.014),mul(cross(across,dir),.028)));
      const wrist=sub(point([0,0,-.018]),pinch);
      arm(-1,wrist,dir,[-.811,-1,-.12],0,0);
      arms.get(-1).across=across;
      // Unload the left palm. Take it around the near edge of the cup,
      // then oppose the fingertips with the thumb before lifting.
      const {reach}=cup;
      const rest=[.143,.2814,.344],acrossL=[-1,.063,0];
      const beside=localPoint(...cup.at),angle=yaw(.426);
      const wristL=add(beside,transform(angle,[.071,-.008,-.044],0));
      const target=lerp(rest,wristL,reach);
      const sweep=sin(PI*reach);
      const pass=(1-Math.exp(-18*(1-reach)))*ease(reach/.772);
      target[0]+=.021*sweep+.037*pass;
      target[1]+=.034*sweep;
      target[2]-=.086*sweep;
      const forward=transform(angle,[-.239,.043,1],0);
      const direction=lerp([-.084,-.121,1],forward,reach);
      arm(1,target,direction,[.66,-.85,-.65],0,.136*(1-ease(reach/.31)));
      const left=arms.get(1);
      left.across=lerp(acrossL,[0,1,0],ease(reach/.956));
      if(reach>.31)left.cup={r:angle,grip:basis(direction,left.across),close:cup.fingers,
        thumb:add(target,transform(angle,[-.066,.022,-.014*(1-cup.fingers)],0)),press:.6,curlPage:0,cup:true};
    }else if(reaching){
      // Right hand on the vertical rail, left hand free to inspect or
      // remove a drink. Both contact points follow the moving door / can.
      const theta=1.518*life.fridge;
      const handle=localPoint(4.439+.407*cos(theta)-.067*sin(theta),1.219,3.983-.407*sin(theta)-.067*cos(theta));
      // Keep the wrist near the free edge of the door as it sweeps past
      // her hip. The fingers encircle the bar, they don't point along its
      // changing surface normal.
      const open=life.fridge;
      const rail=times(yaw(-hero.yaw+.154-.94*open),pitch(-.163-.155*open));
      const wrist=add(handle,transform(rail,[-.020,-.007,-.063],0));
      const forward=transform(rail,[0,0,1],0);
      arm(-1,wrist,forward,[-.78,-.862,-.89],-.28,.737);
      const holding=arms.get(-1);
      holding.across=transform(rail,[0,1,0],0);
      holding.rail=rail;
      const shelf=localPoint(...Apt.coldCan);
      const reading=[.082+.018*sin(t*1.3),.239+.011*breath,.362];
      const raised=lerp([.189,.12,.159],lerp(shelf,reading,inspect),inside);
      raised[1]+=.044*sin(PI*inside)+.031*sin(PI*inspect);
      const clear=taking?ease((age-4.58)/.792):0;
      const carryAt=[.207+.008*breath,.122+.011*glance,.223];
      const can=lerp(raised,carryAt,clear);
      const r=angles(.412*inspect*sin(t*1.07),.079*breath*clear-.163*inspect);
      const gripAt=add(can,transform(r,[.064,-.012,-.034],0));
      // Approach the cylinder on the outside before closing the fingers.
      const approach=ease((1-inside)/.206)*ease(inside/.433)*(taking?1-ease((age-3.107)/.134):1);
      gripAt[0]+=.048*approach;
      gripAt[1]+=.032*approach;
      const closingFingers=ease((inside-.557)/.425);
      if((taking&&carry)||inspect>0)item('can',can,r,1);
      const rest=[.217,-.016,.106];
      const point=lerp(rest,gripAt,drink?ease((age-1.82)/.67):1-(1-inside)**3);
      const close=drink?ease((age-2.309)/.841):closingFingers;
      // The thumb travels with the opening hand. Leaving it pinned to the
      // can while the wrist slides clear forces the joint to straighten
      // abruptly. At contact the offset reaches the same point on the rim.
      grips.set(1,{r,grip:times(r,basis([-.231,.049,1],[0,1,0])),
        thumb:add(point,transform(r,[-.060,.026,-.002],0)),press:.76,curlPage:0,can:true,close});
      arm(1,point,lerp([-.075,-.94,.281],[-.041,.026,.079],close),
        [.697,-.71,-.61],.28,.218+.638*close,grip);
    }else if(drink){
      const r=angles(0,-1.794*sip+.079*breath,0);
      const carryAt=[.207+.008*breath,.122+.011*glance,.223];
      const lifted=lerp(carryAt,[.069,.194+.004*breath,.311],opening);
      const can=lerp(lifted,sub(mouth(),transform(r,[0,.067,.014],0)),sip);
      life.mouth=.138*sip;life.eyes=ease((sip-.826)/.163)*.864;
      can[2]+=.086*sin(sip*PI);
      const point=item('can',can,r,carry);
      if(tab?.reach){
        const finger=pullRing(limbs[0],tab,r,point);
        arm(-1,finger.point,finger.dir,[-.76,-.85,-.53],0,0,tab.reach);
        grips.set(-1,{ring:finger});
      }
      const palm=point([.064,-.012,-.034]);
      grips.set(1,{r,grip:times(r,basis([-.231,.049,1],[0,1,0])),
        thumb:point([.004,.014,-.036]),press:.76,curlPage:0,can:true,close:1});
      arm(1,palm,sub(point([.019,0,.021]),palm),[.697,-.71,-.61],.28,.86,grip);
    }else if(stretch){
      for(const s of [-1,1]){
        if(pose==='shoulder'){
          const a=stretchArm(s),b=stretchArm(-s,true),opening=sin(PI*a);
          const easy=[s*.241,.018+.008*breath,.104];
          const cross=[-s*.203,.393+.009*breath,.221];
          const point=lerp(lerp(easy,cross,a),[s*.081,.284+.006*breath,.213],b);
          point[0]+=s*(.113*opening+.042*sin(PI*b));
          point[2]+=.145*opening+.098*sin(PI*b);
          const relax=[-s*.224,-.976,.258];
          const dir=lerp(lerp(relax,[-s,-.061,.096],a),[-s*.935,.65,.296],b);
          dir[2]+=.91*sin(PI*b);
          arm(s,point,dir,[s*.923,-.663+.481*a,-.498+1.33*a],s*(.26+.516*a-1.426*b),.233);
        }else{
          const sway=pose==='sway';
          const v=extension(s);
          const a=mix(-1.232,1.486,v);
          const x=sway?.157*stretchSide:0;
          const hand=a+.073+.28*v+(sway?.26*v:0);
          const spread=.123+.034*(sway?1:0);
          arm(s,[s*(spread+.39*cos(a))+x,.389+.398*sin(a)+.032*v,.069+.079*(1-v)],
            [s*cos(hand)+x*v,sin(hand),.173],[s*.72,-.159,-1],s*(.259+.44*v),.12-.039*v);
        }
      }
    }else if(waking||!lying&&(pose==='watch'||tucked)){
      // Start from the seated contact, not the tilted chest. As she
      // readjusts, one hand lifts and slides a little ahead of the other.
      const base=transform(old(hips),bind.get(hips));
      for(const {side:s,hand,arm:shoulder,fore} of limbs){
        const {scoot,adjust}=moment;
        const rest=sub(transform(old(hand),bind.get(hand)),base);
        if(!tucked){
          rest[0]+=-.011*scoot+s*.008*adjust;
          rest[1]+=(s>0?.013:.006)*adjust+.004*scoot;
          rest[2]+=s>0?.022*scoot:-.008*scoot;
        }
        const pole=sub(transform(old(fore),bind.get(fore)),transform(old(shoulder),bind.get(shoulder)));
        arm(s,rest,null,pole);
        arms.get(s).resting=times(angles(.055*scoot,.046*adjust),old(hand));
      }
    }else if(side){
      // Leave an open pocket in front of the cheek. The lower hand
      // follows the edge of the pillow, the other lies on its sleeve.
      // The sofa bolster is lower and she rolls further towards the TV.
      const sign=-w;
      for(const s of [-1,1]){
        const underneath=s!==w;
        const wrist=underneath?[(sofa?.212:.222)*sign,sofa?-.049:-.036,-.499]:
          [(sofa?.205:.211)*sign,sofa?-.012:.003,-.368];
        const forward=underneath?[-.086*sign,.124,-1]:[.24*sign,-.106,-1];
        arm(s,wrist,forward,[sign*.84,-.39,.312],s*(underneath?1.50:.52),.27);
      }
    }

    // A held object travels with the palms even while the arms pass
    // through a clearance waypoint or reach the limit of their extension.
    function followGrip(){
      if(life.transfer||laptop||life.task)return;
      if(!life.props.length)return;
      if(remote){
        // The wrist still rolls as the fingers close. Reconstruct the case
        // from the final palm frame, including the cuff's bend correction.
        const {hand,palm}=limbs[0],{dir,across,wrist}=grips.get(-1);
        const {model}=life.props[0],scale=Math.hypot(model[0],model[1],model[2]);
        const palmToCase=transpose(times(basis(dir,across),palm));
        const r=times(mat(hand),palmToCase);
        const p=sub(transform(mat(hand),bind.get(hand)),transform(r,wrist,0));
        for(let j=0;j<12;j++)r[j]*=scale;
        r.set(p,12);
        model.set(times(yaw(hero.yaw,hero.x,hero.z),r));
        return;
      }
      if(drink||reaching||hot||snack||pose==='meal'||pose==='listen'||scene.pillow)return;
      const correction=[0,0,0];
      let count=0;
      for(const l of limbs){
        const request=arms.get(l.side);
        if(!request)continue;
        const actual=transform(mat(l.hand),bind.get(l.hand));
        for(let j=0;j<3;j++)correction[j]+=actual[j]-hip[j]-request.point[j];
        count++;
      }
      if(!count)return;
      const offset=transform(yaw(hero.yaw),mul(correction,1/count),0);
      for(const {model} of life.props)for(let j=0;j<3;j++)model[12+j]+=offset[j];
    }
    // Keep fingers behind the case, and the thumb on its display side.
    function wrap(limb,contact,point,amount){
      const {side:s,hand,palm,tips,thumbs}=limb;
      const {r,grip,thumb,press,curlPage}=contact;
      const axis=times(grip,palm);
      set(hand,axis,amount);
      const aimBone=(i,j,v)=>{
        const rest=transform(axis,off(i,j),0);
        set(i,times(align(rest,v),axis),amount);
      };
      for(let f=0;f<4;f++){
        const [first,mid,end]=tips[f];
        const dy=.052*(1.5-f),a=.54+.084*f-.23*curlPage;
        const hook=(v,z)=>transform(r,[-s*v,dy,z],0);
        if(contact.cup){
          // The two longer fingers travel farther around the cup.
          const extra=f===1||f===2;
          aimBone(first,mid,hook(extra?.592:f?.453:.369,.92));
          aimBone(mid,end,hook(extra?1.017:f?.821:.704,.67));
          aimBone(end,mid,mul(hook(.998,.13),-1));
          continue;
        }
        aimBone(first,mid,hook(contact.can?.53:a,contact.can?.866:.684-.12*f));
        aimBone(mid,end,hook(.99,contact.can?.34:.036-.055*f));
        const last=align(transform(axis,off(mid,end),0),hook(.94,-.293-.064*f));
        set(end,times(last,axis),amount);
      }
      const [a,b,c]=thumbs;
      const start=add(point,transform(axis,off(hand,a),0));
      const tip=transform(r,unit([-s*.773,.324,.582+.122*press]),0);
      const target=sub(sub(thumb,mul(tip,.013)),start);
      const u=Math.hypot(...off(a,b)),v=Math.hypot(...off(b,c));
      const n=unit(target),len=clamp(Math.hypot(...target),Math.abs(u-v)+.002,u+v-.0004);
      const along=(u*u-v*v+len*len)/(2*len);
      const pole=transform(r,[s*.03,.64,-.84],0);
      const out=unit(sub(pole,mul(n,dot(pole,n))));
      const first=add(mul(n,along),mul(out,Math.sqrt(Math.max(0,u*u-along*along))));
      aimBone(a,b,first);
      aimBone(b,c,sub(mul(n,len),first));
      set(c,times(align(transform(axis,off(b,c),0),tip),axis),amount);
    }

    // Elevation and forward reach begin at the collarbone. Rotate it
    // about its own root before measuring the two-bone reach.
    for(const {clav,side:s,arm:upperArm} of limbs){
      // A hand which has not started reaching yet hangs under the moving
      // shoulder. The zero-weight pose of the IK must be that same pose,
      // even after a deep bend over the table.
      if(life.task&&!arms.has(s))set(upperArm,old(upperArm),1);
      if(!arms.has(s)&&!moment.lift&&!life.task)continue;
      const high=overhead?ease((extension(s)-.23)/.77):0;
      const across=pose==='shoulder'?stretchArm(s):0;
      const lift=.317*high+.126*across+moment.lift-(hugging?.cradle||0)*(.151-.031*s);
      const forward=.16*(life.task?.lean||0)+.09*high+.33*across+(pose==='meal'?.158-.079*liftSpoon:hugging?.126+hugging.cradle*.38+(s<0?-.19:.181)*hugging.reach:0);
      if((lift||forward)&&targets.has(top)){
        // Preserve the captured shoulder offset as a shrug starts or ends.
        const base=times(targets.get(top)[0],angles(-s*forward,0,s*lift));
        set(clav,high||across||forward?base:times(base,times(transpose(old(top)),old(clav))),
          life.task?targets.get(top)[1]:k);
      }
    }

    function solve(limb,shoulder){
      const {side:s,arm,fore,elbow,hand,finger,tips}=limb;
      const request=arms.get(s);
      if(!request)return;
      let {point,dir,pole,twist,curl,amount}=request;
      let orient=amount;
      const rolling=lying&&(prone||side);
      const below=s===(prone?1:-w);
      const device=grips.get(s)?.input&&pose!=='pc';
      if(device&&!lying){
        amount=ease(k/(remote?.79:.52));
        orient=remote?k:ease(k/.56);
      }
      const pastHip=life.task&&!seat&&s<0&&scene.id!=='changePoster';
      if(request.approach||pastHip){
        // Move the wrist over the edge before lowering it. Interpolating
        // just the joint rotations cuts through the table on withdrawal.
        const base=transform(old(arm),bind.get(arm));
        const offset=seat?[0,0,0]:sub(shoulder,base);
        const start=sub(add(transform(old(hand),bind.get(hand)),offset),hip);
        const guide=sub(transform(old(fore),bind.get(fore)),base);
        const arc=sin(PI*amount);
        // A target already beyond the right hip (e.g. the folded stack)
        // needs little extra clearance when the hand leaves the table.
        const sweep=pastHip&&!request.approach?ease((point[0]+.324)/.157):1;
        point=lerp(start,point,amount);
        const approach=request.approach||[-.071,.038,.065];
        for(let j=0;j<3;j++)point[j]+=arc*approach[j]*sweep;
        if(pastHip){
          point[0]-=(scene.id==='wipePlace'?.139:.081)*arc*sweep;
          point[2]+=(scene.id==='wipePlace'?.091:.056)*arc*sweep;
        }
        pole=lerp(unit(guide),pole,ease(amount/.62));
        orient=request.approach?ease(amount/.84):amount;
        amount=ease(amount/(pastHip?.19:.61));
      }
      if(!seat&&!remote&&(device&&scene.id==='text'||s<0&&(reaching||grips.get(s)?.ring))){
        // Lead with the elbow outside the purse. Follow the same arc
        // when releasing the fridge rail and when pocketing the phone.
        const start=sub(transform(old(hand),bind.get(hand)),hip);
        const arc=sin(PI*amount);
        point=lerp(start,point,amount);
        point[0]+=s*(s>0?.045:reaching?.123:drink?.174:.106)*arc;
        point[2]+=(reaching?.055:drink?.13:.079)*arc;
        const source=sub(transform(old(fore),bind.get(fore)),shoulder);
        pole=lerp(unit(source),pole,ease(amount/.76));
        if(s<0)pole[0]-=.3*arc;
        amount=ease(amount/.17);
      }
      if(rolling){
        // Unload the lower arm before the shoulder crosses it, then
        // straighten the forearm in front. The free palm follows later.
        const sign=prone?1:-w;
        const start=sub(transform(old(hand),bind.get(hand)),hip);
        const brace=below?[sign*.227,.038,-.354]:[sign*.085,.235,-.226];
        const around=prone?[sign*(below?.218:.284),below?.097:.143,below?-.66:-.577]:brace;
        const come=ease(k/(below?.336:.49));
        const travel=prone?ease((k-.29)/.362):0;
        const end=ease((k-(prone?.574:.35))/(prone?(device?.37:.426):(device?.443:.65)));
        const clear=lerp(start,brace,come);
        if(below)clear[1]+=.042*sin(PI*come);
        else{
          // Lift the free hand off the lap before crossing the ribs.
          clear[0]+=.062*s*sin(PI*come);
          clear[1]=mix(start[1],brace[1],ease(k/.278))+.038*sin(PI*come);
        }
        point=lerp(lerp(clear,around,travel),point,end);
        if(prone&&below){
          point[1]-=.064*sin(PI*end);
          point[2]-=.069*sin(PI*end);
        }
        const towards=below?[-.17*sign,.016,-1]:[.714*sign,.083,-.416];
        dir=grips.has(s)?towards:lerp(towards,dir,end);
        if(below)pole=lerp([sign*.86,-.41,.84],pole,end);
        else{
          const swing=[s*cos(turn)*.86,s*sin(turn)*.98+.119,.697];
          const open=unit(transform(old(arm),off(arm,fore),0));
          const arc=lerp(open,swing,ease(k/.293));
          const goal=side?[sign*.47,.105,.86]:pole;
          pole=lerp(arc,goal,end);
        }
        orient=ease(k/.417);
        amount=ease(k/(below?.085:.14));
      }
      if(lying&&!rolling){
        // Raise the phone from the waist above the face along a shallow arc.
        const origin=sub(transform(old(hand),bind.get(hand)),hip);
        const reach=device?ease(k/.55):k;
        const arc=sin(PI*reach);
        if(device)orient=reach;
        point=lerp(origin,point,reach);
        point[1]+=.112*arc;point[0]+=.073*s*arc;
        pole=lerp([s,-.46,.81],pole,k);
        amount=ease(k/.22);
      }
      if(!remote&&(pose==='listen'||scene.pillow)){
        // Interpolate the wrist endpoint before solving the elbow. Blending
        // two entire arms here would cross the lap and can flip a forearm.
        const from=sub(transform(old(hand),bind.get(hand)),hip);
        const source=sub(transform(old(fore),bind.get(fore)),shoulder);
        const arc=sin(PI*amount);
        point=lerp(from,point,amount);
        point[0]+=s*(hugging?s<0?.085:.02:.043)*arc;
        point[1]+=(hugging?s<0?.188:.056:.049)*arc;
        point[2]+=(hugging?s<0?-.012:.092:.114)*arc;
        pole=lerp(unit(source),pole,ease(amount/.55));
        orient=amount;
        // During the weight shift keep the waiting hand planted on
        // her skirt. Only the reaching hand has begun to travel.
        amount=hugging?ease(k/.158):ease(amount/.15);
      }
      if(seat&&(pose==='meal'||pose==='pc')){
        // The hands start on the lap. Clear the table before reaching
        // forward. Reverse the same arc before the chair turns away.
        const from=sub(transform(old(hand),bind.get(hand)),hip);
        const lift=ease(amount/.49),reach=ease((amount-.42)/(pose==='meal'?.487:.58));
        const high=[s*.168,.355,.149];
        point=lerp(lerp(from,high,lift),point,reach);
        // Approach from the handle end. Release the thumb first and
        // draw the open hand back before lowering it to the lap.
        if(pose==='meal'&&s<0){
          const under=ease((amount-.56)/.214)*(1-ease((amount-.764)/.142));
          point[0]-=.034*under;
          point[1]-=.009*under;
          point[2]-=.022*under;
        }
        const source=sub(transform(old(fore),bind.get(fore)),shoulder);
        pole=lerp(unit(source),pole,ease(amount/.51));
        orient=ease(amount/.53);
        amount=ease(amount/.123);
      }
      // Keep a lane down the middle of the lap for the satchel. The
      // wrist releases before the palm rolls towards the ear pad.
      let lap=0;
      if(sofa&&!tucked&&!lying&&!remote&&!hugging&&(pose==='listen'||pose==='watch')){
        const settle=pose==='listen'?1-ease(orient/.57):1;
        lap=ease(k/.51)*settle;
        const rest=[s*.116,.076-.001*s,.2+.004*s];
        if(pose==='listen'){
          const base=sub(transform(old(hand),bind.get(hand)),hip);
          point=add(point,mul(sub(rest,base),settle));
          amount=ease(k/.158);
        }else{
          point=rest;
          point[1]+=.008*moment.adjust;
          point[2]+=s*.008*moment.scoot;
        }
        pole=lerp(pole,[s*2.3,-.76,-.76],settle);
      }
      const upper=off(arm,fore),lower=off(fore,hand);
      const u=Math.hypot(...upper),v=Math.hypot(...lower);
      const d=sub(add(hip,point),shoulder),n=unit(d);
      const length=clamp(Math.hypot(...d),Math.abs(u-v)+.009,u+v-.002);
      const line=mul(n,length),a=(u*u-v*v+length*length)/(2*length);
      if(request.guide){
        const g=sub(add(hip,request.guide.point),shoulder);
        pole=lerp(pole,unit(g),request.guide.amount);
      }
      let outward=unit(sub(pole,mul(n,dot(n,pole))));
      const r=Math.sqrt(Math.max(0,u*u-a*a));
      const page=grips.get(s)?.page;
      const can=grips.get(s);
      if(can?.can){
        const forward=unit(transform(can.grip,[1,0,0],0));
        const back=sub(mul(n,dot(forward,n)),forward);
        outward=unit(lerp(outward,back,.64*ease(can.close)));
      }
      if(request.cup&&(hot||snack||life.task)){
        // Choose the point on the elbow circle which best aligns the
        // forearm with a cylindrical grip. Retain a soft downward pole.
        const back=sub(mul(n,dot(dir,n)),dir);
        const weight=request.cup.close*(life.task?.kind==='snack'?.41:life.task?.kind==='soda'?.29:.146);
        outward=unit(lerp(outward,unit(back),weight));
      }
      if(page){
        // Bring the elbow around with the reader's hand as the page lifts.
        const back=unit(transform(page.axis,lower,0));
        const guide=mul(sub(back,mul(n,dot(n,back))),-1);
        const weight=(page.support??1)*(.5+.21*page.lift)*ease((k-(prone?.74:.17))/(prone?.24:.74));
        outward=unit(lerp(outward,guide,weight));
      }
      if(rolling){
        // Rotate the elbow about the shoulder–wrist axis. This changes the
        // support height without stretching either bone or moving the grip.
        const tangent=unit([-n[2],0,n[0]]);
        const normal=cross(tangent,n);
        const available=r*normal[1];
        if(available>.0001){
          const elbowZ=shoulder[2]+n[2]*a+outward[2]*r;
          const pad=ease((-elbowZ-.368)/.166);
          const minY=seat.place.seat+.038+(sill?.008:0)+pad*.076;
          const low=(minY-shoulder[1]-n[1]*a)/available;
          const height=dot(outward,normal);
          if(low>height){
            const h=clamp(low,-1,1);
            const sign=below&&side?s:dot(tangent,outward)<0?-1:1;
            outward=add(mul(normal,h),mul(tangent,sign*Math.sqrt(Math.max(0,1-h*h))));
          }
        }
      }
      if(pastHip){
        // When leaning over the work surface, open the elbow a little
        // without disturbing the hand's grip or the contact point.
        const angle=-.499*ease((life.task.lean||0)/.85);
        outward=transform(spin(n,angle),outward,0);
      }
      let up=add(mul(n,a),mul(outward,r)),down=sub(line,up);
      const lapAxis=lap?times(basis([-s*.468,-.037,1],[-s,.055,0]),limb.palm):null;
      if(request.resting){
        const a=align(transform(old(arm),upper,0),up),b=align(transform(old(fore),lower,0),down);
        set(arm,times(a,old(arm)));
        set(elbow,times(blend(a,b,.5),old(elbow)));
        set(fore,times(b,old(fore)));
        set(hand,lap?blend(request.resting,lapAxis,lap):request.resting);
        if(lap)grips.set(s,{lap,support:lap});
        return;
      }
      if(rolling&&below){
        // Support on the near elbow while rotating the forearm clear of
        // the torso. Keep the bend continuous through the pole singularity.
        const settle=prone?ease((k-.889)/.11):ease((k-.346)/.21);
        const lead=ease(k/.39);
        const start=transform(old(arm),upper,0);
        const rest=[s*.202,-.064,-.233];
        const around=prone?ease((k-.351)/.562):0;
        const elbowPos=lerp(rest,[-.188,-.016,-.479],around);
        elbowPos[2]-=.053*sin(PI*around);
        const brace=sub(add(hip,elbowPos),shoulder);
        const support=mul(unit(lerp(start,brace,lead)),u);
        up=mul(unit(lerp(support,up,settle)),u);
        const first=unit(transform(old(fore),lower,0));
        const pivot=[s*.733,.792,.076];
        const arc=lerp(first,pivot,ease(k/.315));
        const reach=unit(sub(d,up));
        const destination=lerp(reach,unit(down),settle);
        down=mul(unit(lerp(arc,destination,ease((k-.228)/.31))),v);
      }
      // A raised arm passes the antipode of the rest pose. Its front
      // seam fixes the roll there. Transport that frame through the bend
      // instead of swinging upper arm, elbow and cuff independently.
      // Lead with the free shoulder. The arm bearing her weight rolls
      // later, so the sleeve never has to spin around the elbow.
      const around=prone?bank((below?0:turn)+(below?.83:-.88)*sin(PI*k)):roll;
      const raised=overhead?times(basis(up,[0,0,1]),limb.sleeve):
        prone?times(align(transform(around,upper,0),up),around):align(upper,up);
      const lowerAxis=times(align(transform(raised,lower,0),down),raised);
      // Once the palm is posed, distribute pronation down the sleeve.
      // This rotates about the elbow–wrist line, keeping both ends fixed.
      function sleeve(){
        let forePose=lowerAxis;
        if(!stretch){
          const [axis,weight]=targets.get(hand);
          const cuff=times(align(transform(axis,lower,0),down),axis);
          let share=.74*orient;
          if(request.carryFrame){
            // Supinating under the rim can cross ±π relative to the bent
            // elbow. Unwrap the angle on the anatomical side of that
            // half-turn to keep the forearm twist continuous.
            const axis=unit(down),r=times(cuff,transpose(lowerAxis));
            const skew=[r[6]-r[9],r[8]-r[2],r[1]-r[4]];
            let turn=Math.atan2(dot(skew,axis),r[0]+r[5]+r[10]-1);
            if(s*turn>PI*.7)turn-=s*2*PI;
            forePose=times(spin(axis,.78*weight*turn),lowerAxis);
          }else{
            if(pose!=='meal'){
              // Ease off when passing through opposing frames during a roll.
              const twist=times(cuff,transpose(lowerAxis));
              const cosine=(twist[0]+twist[5]+twist[10]-1)*.5;
              share=.61*weight*ease((cosine+1)/.23)*(rolling?ease((k-.73)/.27):1);
            }
            forePose=blend(lowerAxis,cuff,share);
          }
        }
        set(arm,raised,amount);
        set(elbow,blend(raised,forePose,.5),amount);
        set(fore,forePose,amount);
      }
      const contact=grips.get(s);
      if(contact){
        // Complete the roll before settling the fingers on the switches.
        const tighten=rolling?ease((k-(prone?.66:.39))/(prone?(device?.251:.29):(device?.39:.49))):orient;
        if(page||contact.ring){
          const grip=page||contact.ring;
          set(hand,grip.axis,tighten);
          for(const [i,rot] of grip.joints)set(i,rot,tighten);
        }else if(contact.input){
          if(rolling){
            const open=times(spin(dir,twist),align(off(hand,finger),dir));
            devices.pose(limb,contact,tighten,set);
            set(hand,blend(open,targets.get(hand)[0],tighten),orient);
          }else if(remote){
            devices.pose(limb,contact,ease((k-.18)/.56),set);
            set(hand,targets.get(hand)[0],orient);
          }else devices.pose(limb,contact,orient,set);
        }else if(contact.can){
          const launch=times(spin(dir,twist),align(off(hand,finger),dir));
          wrap(limb,contact,request.point,orient*contact.close);
          set(hand,blend(launch,targets.get(hand)[0],contact.close),orient);
        }else if(rolling){
          const axis=times(spin(dir,twist),align(off(hand,finger),dir));
          set(hand,axis,orient);
          if(tighten<.0001)return sleeve();
          wrap(limb,contact,request.point,tighten);
          set(hand,blend(axis,targets.get(hand)[0],tighten),orient);
        }else wrap(limb,contact,request.point,tighten);
        return sleeve();
      }
      const fingers=off(hand,finger);
      // Use the forearm frame across the chest and the thumb edge for
      // supported grips. Neither has a pole at the antipode of the fingers.
      const handAxis=request.across||overhead?
        times(basis(dir,request.across||[0,0,1]),limb.palm):pose==='shoulder'?
        times(spin(dir,twist),times(align(transform(lowerAxis,fingers,0),dir),lowerAxis)):
        times(spin(dir,twist),align(fingers,dir));
      if(request.cup){
        if(request.cup.input)devices.pose(limb,request.cup,request.cup.close,set);
        else wrap(limb,request.cup,request.point,request.cup.close);
        if(request.cup.input)grips.set(s,request.cup);
      }
      if(request.food){
        devices.pose(limb,request.food,orient,set);
        grips.set(s,request.food);
      }
      // Evaluate the cuff in the final palm frame throughout the trip
      // from the lap to the ear pad. A change of frame midway twists
      // the sleeve when support transfers from the knee to the dial.
      if(lap||pose==='listen'){
        const h=blend(blend(old(hand),handAxis,orient),lapAxis,lap);
        set(hand,h,1);
        if(lap)grips.set(s,request.cup?{lap,cup:true,close:orient}:{lap,support:lap});
      }else set(hand,handAxis,orient);
      sleeve();
      // A plate changes grips several times without relaxing the wrist.
      // Preserve the interpolated palm frame until both hands are free.
      if(request.carryFrame)grips.set(s,{support:request.carryFrame});
      if(request.support){
        // A contact pose uses the thumb edge of the palm as a second
        // axis. Carry the same frame through each joint, bending the
        // pads around an edge or laying them flat on a work surface.
        const {joint,weight}=request.support;
        const hold=orient*weight;
        grips.set(s,{support:hold});
        for(const [i,chain] of [...tips,limb.thumbs].entries()){
          let axis=handAxis;
          for(let j=0;j<3;j++){
            const v=j<2?off(chain[j],chain[j+1]):off(chain[1],chain[2]);
            const goal=joint(i,j);
            axis=times(align(transform(axis,v,0),goal),axis);
            set(chain[j],axis,hold);
          }
        }
      }else if(request.rail){
        const fold=(chain,dirs)=>{
          const [a,b,c]=chain;
          let r=handAxis;
          for(let j=0;j<3;j++){
            const v=j?off(b,c):off(a,b);
            const goal=transform(request.rail,dirs[j],0);
            r=times(align(transform(r,v,0),goal),r);
            set(chain[j],r,orient*ease(amount/.83));
          }
        };
        for(let i=0;i<tips.length;i++){
          const y=.038*(1.4-i);
          fold(tips[i],[[.163,y,1],[1,y,.079],[.72,y,-.92]]);
        }
        fold(limb.thumbs,[[.918,.476,.684],[.368,-.118,1],[-.236,-.284,1]]);
      }else if(pose==='meal'&&s<0){
        // The index curls over the handle, the middle finger supports
        // it from underneath. Begin cupping the fingers on approach,
        // from little finger to index, then close the thumb last.
        const grip=basis(dir,request.across);
        function fold(chain,directions){
          const digit=tips.indexOf(chain);
          const close=digit<0?ease((k-.471)/.264):ease((k-.545+digit*.018)/.407);
          for(const [j,i] of chain.entries()){
            const base=j<2?off(i,chain[j+1]):off(chain[1],i);
            const [x,y,z]=directions[j],toward=transform(grip,[z,y,-x],0);
            set(i,times(align(transform(handAxis,base,0),toward),handAxis),orient*close);
          }
        }
        fold(tips[0],[[.324,.28,.922],[1,.082,.18],[.61,-.206,-.827]]);
        for(let i=1;i<tips.length;i++)fold(tips[i],[
          [.41+i*.118,.085,.89-i*.137],[1,-.028,-.38-i*.259],[.15,-.05,-1]
        ]);
        const closeThumb=ease((k-.751)/.193);
        fold(limb.thumbs,[lerp([.55,.704,.4],[.476,.391,.81],closeThumb),
          lerp([.25,.74,.6],[.24,-.04,.973],closeThumb),lerp([.2,.12,.88],[.17,-.65,.74],closeThumb)]);
      }else if(curl>.01&&!request.cup&&!request.food){
        const across=transform(handAxis,sub(bind.get(limb.index),bind.get(limb.little)),0);
        for(let i=0;i<tips.length;i++){
          const joints=tips[i],bend=(request.switch?i?.76:.018:curl)*(i===0?.67:.92+.08*i);
          for(let j=0;j<joints.length;j++){
            const angle=-s*bend*(.29+j*.554);
            set(joints[j],times(spin(across,angle),handAxis),orient);
          }
        }
      }
    }
    // All overrides are absolute rotations. Unchanged fingers, ribbons and
    // hair inherit the parent's delta, preserving their captured local pose.
    for(const [i,parent] of order){
      const p=bind.get(i),m=mat(i);
      const at=i===root?sub(hip,transform(times(roll,old(root)),bind.get(hips),0)):transform(mat(parent),p);
      for(const l of limbs)if(i===l.arm)solve(l,at);
      const override=targets.get(i);
      let transformDelta=i===root?roll:delta.get(parent);
      if(override){
        const fixedHand=i===limbs[0].hand||i===limbs[1].hand;
        const original=fixedHand?old(i):times(fingerBones.has(i)?delta.get(parent):roll,old(i));
        let r;
        // Lowering a near-vertical arm can cross 180 degrees in world
        // space. Blend the wrist and fingers in the moving parent frame.
        if((stretch&&fixedHand||fingerBones.has(i))&&targets.has(parent)){
          const start=times(transpose(old(parent)),old(i));
          const end=times(transpose(targets.get(parent)[0]),override[0]);
          r=times(mat(parent),blend(start,end,override[1]));
        }else r=blend(original,override[0],override[1]);
        m.set(r);
        transformDelta=times(r,transpose(old(i)));
      }else m.set(times(transformDelta,old(i)));
      const strand=strands.get(i);
      if(strand&&k>0&&!passive){
        // The roots follow the head. Below the nape gravity takes over
        // when leaning forward, or lays the braid along the cushion.
        const {j,v}=strand;
        const d=transform(m,v,0);
        const fall=lying?[side?w*.46:-.16,-.42+.086*j,.78]:
          [.57-.065*j+.079*sin(t*1.09-j*.213),-.84,-.34+.062*j+.043*breath];
        const strength=(lying?.88:.74)*k*(.48+.13*j);
        const next=lerp(unit(d),unit(fall),strength);
        m.set(times(align(d,next),m));
        transformDelta=times(m,transpose(old(i)));
      }
      if(moment.touch?.name==='hair'&&(i===temple||i===tip||i===veil)){
        // Displace the temple lock in head space. The ends trail the
        // fingertip and settle a fraction later than the root.
        const {u,hand}=moment.touch, face=mat(head);
        const swing=t=>ease((t-1.47)/1.07)*(1-ease((t-2.63)/1.43));
        const amount=(i===temple?swing(u):swing(u-.16)-swing(u))*ease(hand/.3);
        const brush=times(face,times(angles(0,.23*amount,.092*amount),transpose(face)));
        m.set(times(brush,m));transformDelta=times(m,transpose(old(i)));
      }
      delta.set(i,transformDelta);
      m.set(sub(at,transform(m,p,0)),12);
    }
    if(moment.touch)touch(frame,moment.touch,!seat);
    wrists(frame,hero,k,lying&&(prone||side),grips,reaching);
    followGrip();
    if(moment.wave)memoryWave?.(frame,moment.wave);
    if(scene.pillow&&!remote){
      Apt.embrace(life,hero,limbs,i=>transform(mat(i),bind.get(i)));
      life.hugging=true;
    }
    // The head carries the large motion. Use the eye pivots only for small
    // tracking movements and the short return across a line of print.
    if(!remote&&!handle){
      const face=mat(head),across=transpose(face);
      const origin=transform(face,[0,1.413,.064]);
      const point=life.props[0]?.model;
      const display=pose==='watch'||pose==='pad'||pose==='pc';
      let aim;
      if(life.task?.gaze){
        aim=add(hip,life.task.gaze);
      }else if(laptop){
        const {screen,sheet,left}=Apt.tableKeys,{rest,check,glance}=life.controls;
        const view=lerp(lerp(localPoint(...screen),localPoint(...left),glance),localPoint(...sheet),check);
        aim=add(hip,lerp(view,[.85,.7,1.56],rest));
      }else if(display){
        const desk=scene.spot==='desk';
        aim=add(hip,desk?localPoint(-2.181,1.135,-1.854):localPoint(.505,1.18,-3.49));
        if(hugging&&point)aim=lerp(aim,add(hip,localPoint(point[12],point[13]+.08,point[14]+.034)),hugging.look);
        if(pose==='pc'){
          const glanceDown=study?life.controls.glance:ease((age%13.5-10.05)/.56)*(1-ease((age%13.5-11.36)/.79));
          if(study){
            aim[0]+=.39*life.controls.scan-.219;
            aim[1]+=.24*life.controls.think;
          }
          aim=lerp(aim,add(hip,localPoint(-1.896,.811,-1.787)),glanceDown);
        }
      }else if(pose==='meal'){
        const plate=localPoint(3.387,.879,.4);
        aim=add(hip,lerp(plate,localPoint(...cup.at),cup.look));
      }else if(snack&&point){
        const follow=snack.watch*(1-.85*snack.lift);
        aim=lerp(origin.map((v,i)=>v+face[i+8]),add(hip,localPoint(point[12],point[13]+.055,point[14])),follow);
      }else if(hot){
        if(hot.pouring||hot.returning)aim=add(hip,localPoint(...(hot.press>.4?Apt.brewKey:Apt.coffeePoint)));
        else if(point&&hot.seek>.001)aim=lerp(origin.map((v,i)=>v+face[i+8]),add(hip,localPoint(point[12],point[13]+.058,point[14])),hot.seek*(1-.79*hot.sip));
      }else if(life.task?.kind==='bag'&&point){
        const gift=life.props.find(p=>p.id==='glazed'||p.id.startsWith('gift-'));
        const m=gift?.model||point;
        const y=gift?(gift.id==='glazed'||gift.id==='gift-ticket'?.019:.074):.214;
        aim=add(hip,localPoint(m[12],m[13]+y,m[14]));
      }else if(point&&pose!=='listen'){
        aim=add(hip,localPoint(point[12],point[13],point[14]));
      }
      const dir=aim?unit(transform(across,sub(aim,origin),0)):[0,0,1];
      const focus=1-moment.away;
      const visible=1-ease((Math.max(moment.lids+moment.joy,moment.blink,life.eyes)-.43)/.47);
      const y=visible*clamp(-dir[1]*.167*focus+moment.eyeY,-.046,.055);
      const track=ease((k-.55)/.448);
      for(const i of eyes){
        const p=bind.get(i),at=transform(face,p);
        const converge=display||!aim?0:p[0]*.371;
        const x=visible*clamp((dir[0]*.172-converge)*focus+moment.eyeX,-.054,.054);
        const m=mat(i),r=blend(m,times(face,angles(x,y)),track);
        m.set(r);m.set(sub(at,transform(m,p,0)),12);
      }
    }
  };
};
