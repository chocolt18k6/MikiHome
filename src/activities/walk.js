'use strict';
Apt.walk=room=>{
  const {PI,sin,cos,clamp,mix,times,view,perspective}=Apt;
  const entrance=[1.51,-1.83,-.261,.117,2.83,-.41];
  // Name, character X/Z, view yaw/pitch, boom length, facing, plan X/Z.
  const places=[
    ['客厅',...entrance,2.56,-1.35],
    ['落地窗',1.562,-3.9,-.16,.052,2.756,2.93,3.32,-4.035],
    ['餐厅',2.12,.568,-1.57,.241,2.64,1.56,4.031,.706],
    ['厨房',.876,2.877,-3.04,.205,2.625,1.87,2.731,3.511],
    ['主卧',-3.91,-1.382,.89,.292,1.894,-2.153,-4.343,-2.59],
    ['游戏房',-1.151,-1.248,.508,.21,2.253,-2.65,-1.178,-1.85],
    ['洗面室',-3.082,2.885,Math.PI,.168,2.68,-.69,-3.202,3.515],
    ['浴室',-4.56,2.737,-.348,.173,2.41,-.597,-4.996,3.416],
    ['厕所',-1.718,1.933,1.345,.18,2.445,0,-1.73,2.106],
    ['玄关',-.449,3.911,PI,.164,2.755,-2.85,-.584,4.267],
    ['走廊',-3.689,.671,1.568,.142,2.867,1.36,-2.99,.676],
    ['窗边榻',-.921,-3.143,.132,.351,2.431,-2.855,-1.11,-4.1]
  ];
  const game=Apt.arcade();
  const hero={x:0,z:0,yaw:0,game},orbit={yaw:0,pitch:0,zoom:0,first:false,mode:'fade'};
  let inside=false,boom=Infinity;
  let vx=0,vz=0,recovery=0,yawRate=0;
  function reset(i=0){
    const [,x,z,yaw,pitch,zoom,a]=places[i];
    Object.assign(hero,{x,z,yaw:a,action:'free',seat:null,look:0,pivot:null,bend:null,walkPhase:null});
    Object.assign(orbit,{yaw,pitch,zoom,first:false});
    inside=false;boom=Infinity;
    game.stop();vx=vz=recovery=yawRate=0;
  }
  reset();
  function locate(){
    const {x,z}=hero;
    if(x<.25){
      if(z<-.07)return x< -2.47?'主卧':z< -2.986?'窗边榻':'游戏房';
      if(z<1.4)return '走廊';
      if(x< -4.1)return z<2.33?'走廊':'浴室';
      if(x< -2.32)return '洗面室';
      if(z>=3.49)return '玄关';
      return x< -1.13?'厕所':'走廊';
    }
    if(z< -3.57)return '落地窗';
    if(z>1.88)return '厨房';
    return z>-.52&&x>1.55?'餐厅':'客厅';
  }
  const radius=.291;
  function push(){
    let displaced=false;
    for(const b of room.solids){
      const dx=hero.x-clamp(hero.x,b.x-b.w,b.x+b.w);
      const dz=hero.z-clamp(hero.z,b.z-b.d,b.z+b.d);
      const d=Math.hypot(dx,dz);
      if(d>=radius-.00001||d===0)continue;
      displaced=true;
      hero.x+=dx*(radius-d)/d;hero.z+=dz*(radius-d)/d;
    }
    return displaced;
  }
  function startBend(delta){
    const phase=hero.walkPhase;
    const foot=Math.floor((phase+7)/15)%2===0?1:-1;
    // Open towards the free leg on an exact reversal. If that side is
    // obstructed, test the other arc, then a tighter one.
    const turns=Math.abs(delta)>PI-.02?[-foot*PI,foot*PI]:[delta];
    for(const scale of [1,.9])for(const change of turns){
      const p=Apt.walkBend(phase,hero.yaw,change,scale);
      const origin=p.point(p.cue);
      p.x=hero.x-origin[0];p.z=hero.z-origin[2];
      let clear=true;
      for(let f=p.cue;f<=p.exit+3.5;f+=.5){
        const [x,,z]=p.point(f);
        for(const b of room.solids){
          const dx=Math.max(0,Math.abs(x+p.x-b.x)-b.w);
          const dz=Math.max(0,Math.abs(z+p.z-b.z)-b.d);
          if(dx*dx+dz*dz<(radius+.001)**2){clear=false;break}
        }
        if(!clear)break;
      }
      if(clear)return p;
    }
    return null;
  }
  function followBend(dt,fast){
    yawRate=0;
    const p=hero.bend;
    const speed=fast?1.225:.857;
    const [x,,z]=p.point(p.at);
    const rate=speed*Apt.stride.frames/Apt.stride.length;
    const advance=dt*rate*(1+.23*sin(PI*p.part(p.at)));
    p.at+=advance;
    const [nx,,nz]=p.point(p.at);
    const d=Math.hypot(nx-x,nz-z);
    hero.x=nx+p.x;hero.z=nz+p.z;hero.yaw=p.angle(p.at);
    hero.look=Math.sign(p.delta)*.39*sin(PI*clamp((p.at-p.cue)/(p.end-p.cue)));
    recovery=.48;
    vx=sin(hero.yaw)*speed;vz=cos(hero.yaw)*speed;
    if(p.at>=p.exit)hero.bend=null;
    return d;
  }
  // Transfer weight into a turn from rest, then step through it.
  // A committed turn finishes on two feet even if the key is released.
  function pivotPlan(delta,arrival=false){
    // The last two footfalls and the start of the turn share one clock.
    // Let the trailing heel settle before transferring load to that leg.
    const gatherRate=hero.life?1.16:1.6;
    return {start:hero.yaw,delta,clock:0,progress:0,rotation:0,gatherRate,
      prepare:Math.max(arrival?.06:0,recovery/gatherRate),
      duration:arrival?.419+.124*Math.abs(delta):.392+.122*Math.abs(delta)};
  }
  function changeHeading(dt,requested){
    let p=hero.pivot;
    if(!p&&requested!==null){
      const delta=angle(requested-hero.yaw);
      if(Math.abs(delta)>(recovery>0?1.69:1.25)){
        p=hero.pivot=pivotPlan(delta);
        vx=vz=recovery=0;
      }
    }
    if(!p)return false;
    yawRate=0;
    p.clock+=dt;
    const t=p.progress=clamp((p.clock-p.prepare)/p.duration);
    p.rotation=p.delta*ease((t-.062)/.89);
    hero.yaw=p.start+p.rotation;
    hero.look=clamp(p.delta*.235,-.54,.54)*ease(t/.28)*(1-ease((t-.35)/.61));
    if(t===1){hero.pivot=null;hero.look=0}
    return true;
  }
  // In the apartment, a route corner can change the desired heading in
  // one tick. Ease the torso into that turn with a critically damped
  // response. The eyes lead and the hands follow a smaller arc per tick
  // while carrying a drink, tray or book. Keep manual steering responsive.
  function steer(dt,heading){
    const life=hero.life;
    if(!life)return clamp(heading*(1-Math.exp(-dt*14)),-8*dt,8*dt);
    const loaded=life.carry||life.task?.stage||life.transfer?.travel;
    const rate=loaded?10.5:14.5,limit=loaded?3.35:4.87;
    const arc=clamp(heading,-2*limit/rate,2*limit/rate);
    const decay=Math.exp(-rate*dt),slope=rate*arc-yawRate;
    const turn=arc-(arc+dt*slope)*decay;
    yawRate=(yawRate+dt*rate*slope)*decay;
    return turn;
  }
  function move(dt,x,z,fast){
    const requested=Math.hypot(x,z)>.16?orbit.yaw+Math.atan2(x,z):null;
    if(hero.bend&&hero.bend.at>=hero.bend.end&&requested===null){
      hero.bend=null;vx=vz=0;return 0;
    }
    if(!hero.bend&&!hero.pivot&&requested!==null&&hero.walkPhase!==null&&Math.hypot(vx,vz)>.105){
      const delta=angle(requested-hero.yaw);
      if(Math.abs(delta)>1.69)hero.bend=startBend(delta);
    }
    if(hero.bend)return followBend(dt,fast);
    if(changeHeading(dt,requested))return 0;
    const a=orbit.yaw,rate=(fast?1.225:.857)/Math.max(1,Math.hypot(x,z));
    const step=1-Math.exp(-dt*11);
    vx=mix(vx,(x*cos(a)+z*sin(a))*rate,step);
    vz=mix(vz,(z*cos(a)-x*sin(a))*rate,step);
    if(Math.hypot(vx,vz)<.018)vx=vz=0;
    const oldX=hero.x,oldZ=hero.z;
    // Keep a short first step on a sharp change of direction. The
    // character should face the new path before reaching full speed.
    const alignment=cos(Math.atan2(vx,vz)-hero.yaw);
    const stepScale=.24+.76*clamp((alignment+.42)/1.19);
    for(let j=0;j<3;j++){
      const x0=hero.x,z0=hero.z;
      hero.x+=dt*stepScale*vx/3;hero.z+=dt*stepScale*vz/3;
      // A slide against furniture can push the capsule into a second wall.
      // Reject a step if it cannot fit in the gap between the two.
      for(let i=0;push();i++){
        if(i===7){hero.x=x0;hero.z=z0;break}
      }
    }
    const dx=hero.x-oldX,dz=hero.z-oldZ,travel=Math.hypot(dx,dz);
    let glance=0;
    if(travel>.0001){
      const delta=Math.atan2(dx,dz)-hero.yaw;
      const heading=Math.atan2(sin(delta),cos(delta));
      hero.yaw+=steer(dt,heading);
      glance=clamp(heading*.32,-.237,.237);
    }else yawRate=0;
    hero.look=mix(hero.look,glance,1-Math.exp(-dt*14));
    recovery=travel>dt*.051?.48:Math.max(0,recovery-dt);
    return travel;
  }
  const angle=a=>Math.atan2(sin(a),cos(a));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  let speed=0,clock=0,heading=0,turn=0,place,via,leave=false,fromCushion=false;
  // Check the full approach, not just distance to the cushion. A short
  // detour round the back corner gives access from beside the desk chair.
  function clear(a,b){
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.032);
    for(let i=1;i<=n;i++){
      const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n);
      for(const q of room.solids){
        const dx=Math.max(0,Math.abs(x-q.x)-q.w),dz=Math.max(0,Math.abs(z-q.z)-q.d);
        if(dx*dx+dz*dz<(radius-.00048)**2)return false;
      }
    }
    return true;
  }
  function nearest(solid){
    if(hero.action!=='free'||hero.pivot||hero.bend)return null;
    let choice=null,best=Infinity;
    for(const s of room.seats){
      if(solid&&s.solid!==solid)continue;
      const dx=hero.x-s.x,dz=hero.z-s.z,d=Math.hypot(dx,dz);
      if(d>s.range+1e-6)continue;
      const forward=dx*sin(s.yaw)+dz*cos(s.yaw);
      const side=dx*cos(s.yaw)-dz*sin(s.yaw);
      if(Math.abs(side)>s.side+1e-6)continue;
      if(s.kind==='sofa'){
        const gap=sofa.front-hero.x;
        if(gap<radius||Math.hypot(gap,dz)>.950001)continue;
      }else if(s.kind!=='chair'&&forward<.43)continue;
      const stand={x:s.standX,z:s.standZ};
      let corner=null;
      if(!clear(hero,stand)){
        if(s.kind!=='chair')continue;
        const q=s.solid;
        let length=1.65;
        for(const i of [-1,1])for(const j of [-1,1]){
          const p={x:q.x+i*(q.w+.31),z:q.z+j*(q.d+.31)};
          const total=Math.hypot(p.x-hero.x,p.z-hero.z)+Math.hypot(p.x-stand.x,p.z-stand.z);
          if(total<length&&clear(hero,p)&&clear(p,stand)){corner=p;length=total}
        }
        if(!corner)continue;
      }
      const score=d+.055*(dx*sin(hero.yaw)+dz*cos(hero.yaw));
      if(score<best){choice={place:s,via:corner};best=score}
    }
    return choice;
  }
  const sofa=room.sofa;
  const canSit=()=>!!nearest();
  function start(stage){hero.action=stage;clock=0;fromCushion=false}
  function recline(){
    if(!place?.restView)return;
    if(hero.action==='seated')start('lie');
    else if(hero.action==='lying')start('sitUp');
    else return;
    leave=false;orbit.first=false;
  }
  function play(){
    if(hero.action==='seated'&&place.id==='desk'){
      if(!game.active)orbit.first=false;
      game.press();
    }
  }
  function interact(solid,exitYaw){
    if(game.active){game.stop();orbit.first=false;return}
    if(hero.action==='approach'){hero.action='free';return}
    if(hero.action==='lying'){recline();return}
    if(hero.action==='seated'){
      if(place.face!==undefined&&Number.isFinite(exitYaw)){
        // Changing the exit tangent must leave the initial, table-facing
        // pose intact. Keep the shared room seat unchanged for next time.
        place={...place,yaw:exitYaw,standX:place.x+sin(exitYaw)*place.stand,
          standZ:place.z+cos(exitYaw)*place.stand};
        heading=hero.yaw-angle(place.face-exitYaw);turn=0;
      }
      start('rise');return;
    }
    const target=nearest(solid);
    if(!target)return;
    ({place,via}=target);
    start('approach');hero.look=0;orbit.first=false;
    vx=vz=speed=yawRate=0;leave=false;
  }
  // Scripted entrances use exactly the same weight transfer as manual
  // interaction. A scene loaded mid-activity may start already settled.
  function takeSeat(target,resting=false,settled=false){
    place=target;via=null;leave=false;hero.look=0;
    hero.pivot=hero.bend=null;
    vx=vz=speed=recovery=yawRate=0;
    if(settled){
      heading=place.yaw;turn=0;
      start(resting?'lying':'seated');
      advance(0,0,0,false);
    }else start('approach');
  }
  function shiftSeat(target){
    const lift=target.curl&&!place.curl;
    takeSeat(target,hero.action==='lying',true);
    if(lift){
      // She is already supported. Replaying even the tail of the landing
      // lean here makes the head jump forward before the heels move.
      start('sit');clock=1.41;fromCushion=true;
      advance(0,0,0,false);
    }
  }
  function face(dt,yaw){
    vx=vz=yawRate=0;
    const delta=angle(yaw-hero.yaw);
    if(!hero.pivot&&Math.abs(delta)>.37)hero.pivot=pivotPlan(delta,true);
    recovery=0;
    if(changeHeading(dt,null))return false;
    hero.yaw+=delta*(1-Math.exp(-dt*9));
    hero.look*=Math.exp(-dt*11);
    return Math.abs(delta)<.01;
  }
  function advance(dt,x,z,fast){
    const moving=Math.hypot(x,z)>.08;
    if(moving&&hero.action==='approach')hero.action='free';
    if(moving&&hero.action==='seated'){
      if(game.active){game.stop();orbit.first=false}
      interact();
    }
    game.update(dt);
    if(moving&&hero.action==='lying'){recline();leave=true}
    if(hero.action==='free')return move(dt,x,z,fast);
    const stage=hero.action;
    const sill=place.kind==='daybed'||place.curl,desk=place.id==='desk';
    if(stage==='approach'||stage==='turn'||stage==='lie'||stage==='sitUp'||
        (stage==='sit'&&place.kind==='chair')||(sill&&(stage==='sit'||stage==='rise'))){
      const k=1-Math.exp(-dt*3.9);
      let view=stage==='lie'?place.restView:place.view;
      if(sill){
        // Keep the feet in the frame at the edge, then follow the
        // seated turn. Allow a free orbit once each pose is reached.
        const sleeping=stage==='lie'||stage==='sitUp';
        const fraction=sleeping?(stage==='lie'?ease(clock/1.94):1-ease(clock/2.14)):
          stage==='sit'?1-ease((clock-1.8)/2.22):stage==='rise'?ease(clock/2.28):1;
        const end=sleeping?place.restView:place.edgeView;
        view=place.view.map((v,i)=>mix(v,end[i],fraction));
      }
      let viewYaw=place===sofa?view[0]+.76*clamp((3.47-hero.x)/1.90):view[0];
      if(place.kind==='chair'){
        const entry=place.id==='desk'?1.257:place.x>4?(viewYaw>PI/2?PI-.12:.12):viewYaw;
        viewYaw=mix(entry,viewYaw,stage==='sit'?ease(clock/1.53):0);
      }
      orbit.yaw+=angle(viewYaw-orbit.yaw)*k;
      orbit.pitch=mix(orbit.pitch,view[1],k);orbit.zoom=mix(orbit.zoom,view[2],k);
    }
    if(stage==='approach'){
      const dx=(via?.x??place.standX)-hero.x,dz=(via?.z??place.standZ)-hero.z,d=Math.hypot(dx,dz);
      if(changeHeading(dt,d>.08?Math.atan2(dx,dz):null))return 0;
      speed=Math.min(speed+dt*2.9,.738,Math.sqrt(3.15*d));
      const travel=Math.min(d,dt*speed);
      if(d>.00001){
        hero.yaw+=angle(Math.atan2(dx,dz)-hero.yaw)*(1-Math.exp(-dt*9.8));
        hero.x+=dx*travel/d;hero.z+=dz*travel/d;
      }
      if(d<=travel+.00001){
        if(via){via=null;return travel}
        heading=hero.yaw;turn=angle(place.yaw-heading);recovery=0;
        start('turn');
      }
      return travel;
    }
    clock+=dt;
    const turnTime=.468+Math.abs(turn)*.124;
    const enter=clock-.455;
    const pivot=stage==='turn'?clamp((enter-.205)/turnTime):1;
    const align=stage==='turn'?clamp(enter/.265):1;
    const rotation=turn*ease((pivot-.062)/.89);
    // Chair entry is from the aisle. Pivot towards the table only once
    // the pelvis is supported, and reverse that sequence on standing.
    const swivel=place.face===undefined?0:angle(place.face-place.yaw);
    // On the window seat the turn and leg lift are part of sitting.
    // Reclining starts from the cushion, with both feet already up.
    const extra=desk ? 1.51 : swivel ? .92 : sill ? 2.65 : 0;
    const rise=clock-extra;
    const tuck=!sill||stage==='turn'?0:stage==='sit'?clamp((clock-1.41)/2.94):
      stage==='rise'?1-clamp(clock/extra):1;
    // In companion mode the activity rig owns the reach. This keeps
    // the hands off the keyboard when the controller is selected.
    const typing=!desk||hero.life||stage==='turn'?0:stage==='sit'?ease((clock-2.35)/.84):
      stage==='rise'?1-ease(clock/.69):1;
    const slide=!swivel||stage==='turn'?0:stage==='sit'?clamp((clock-1.49)/.98):
      stage==='rise'?1-clamp((clock-(desk?.6:0))/.91):1;
    const exit=stage==='rise'?clamp((rise-1.36)/.74):0;
    const step=(stage==='turn'?ease((enter-.045)/.45):1)-ease(exit);
    const t=stage==='turn'?0:stage==='sit'&&!fromCushion?clamp(clock/1.7):stage==='rise'?1-clamp(rise/1.53):1;
    const down=ease((t-.125)/.66),retreat=ease((t-.095)/.685);
    // The pelvis is the centre of the seated turn. Slide towards the
    // pillow as the legs clear the edge, keeping the body over the bed.
    const rest=stage==='lie'?clamp(clock/(sill?2.52:2.86)):stage==='lying'?1:stage==='sitUp'?1-clamp(clock/2.56):0;
    const settle=ease((rest-.11)/.73);
    const relax=ease((tuck-.18)/.72)*(1-settle);
    const sweep=sill?ease((tuck-.15)/.57):ease((rest-.128)/.53);
    const radius=mix(place.stand,place.depth,step)*(1-sweep);
    const facing=place.yaw+swivel*ease(slide)+((place.lieYaw??PI*.5)-place.yaw)*sweep;
    hero.yaw=heading+rotation+facing-place.yaw;
    hero.x=place.x+sin(facing)*radius;
    hero.z=place.z+cos(facing)*radius;
    if(sill){
      // Push from the edge, then settle onto the side pillow. Once
      // reclining, move the hips down the seat to make room for the head.
      const slideAcross=.57*ease((tuck-.074)/.454)+.43*ease((tuck-.471)/.454);
      hero.x+=slideAcross*(place.cushionX-place.x)+settle*(place.bedX-.124-place.cushionX);
      // Lead with the hips, giving the head room to clear the upright cushion.
      hero.x+=.067*sin(PI*ease((rest-.226)/.77));
      hero.z+=ease((tuck-.32)/.484)*(place.cushionZ-place.z)+settle*(place.bedZ-place.cushionZ);
    }else if(rest>0){
      const scoot=ease((rest-.078)/.624);
      hero.x+=scoot*((place.lieX??place.bedX-.124)-place.x);
      hero.z+=scoot*(place.bedZ-place.z);
    }
    const back=retreat*place.depth*(1-sweep);
    const foam=hero.life?(place.kind==='sofa'?.028:place.kind==='daybed'?.024:place.kind==='bed'?.023:0):0;
    hero.seat={down,back,foam,home:!!hero.life,lean:ease(t/.49)*(1-ease((t-.595)/.405)),
      hands:ease((t-.01)/.87),pivot,turn,step,exit,place,stage,rotation,align,
      tuck,relax,typing,rest,sweep,slide,swivel,x:hero.x-sin(facing)*back,z:hero.z-cos(facing)*back,
      blend:stage==='turn'?ease((clock-.30)/.155):stage==='rise'?1-ease((rise-1.965)/.28):1};
    if(stage==='turn'&&clock>=turnTime+.72)start('sit');
    if(stage==='sit'&&clock>=1.7+extra)start('seated');
    if(stage==='lie'&&rest>=1)start('lying');
    if(stage==='sitUp'&&rest<=0)start(leave?'rise':'seated');
    if(stage==='rise'&&rise>=2.245){start('free');hero.seat=null}
    return 0;
  }
  // A partition between the player and the lens no longer pushes the
  // camera forward. Use the room's collision boxes to find its near face.
  const stops=room.solids.concat(room.cameraStops);
  function obstruction(x,z,aim,eye,seat){
    const dx=eye[0]-x,dz=eye[2]-z,dy=eye[1]-aim;
    const ix=1/(dx||1e-9),iz=1/(dz||1e-9),iy=1/(dy||1e-9);
    const ax=Math.abs(ix),az=Math.abs(iz),ay=Math.abs(iy);
    const sx=Math.sign(dx),sz=Math.sign(dz);
    const planes=[];
    for(const b of stops){
      if(b===seat)continue;
      const bottom=b.bottom||0;
      const u=(b.x-x)*ix,v=(b.z-z)*iz,h=((bottom+b.top)*.5-aim)*iy;
      const w=b.w*ax,d=b.d*az,k=(b.top-bottom)*.5*ay;
      // Minimal expansion of the box that makes all three ray intervals
      // overlap [0,1]. This gives a continuous fade around jambs and trim.
      const gap=Math.max(0,(Math.abs(u-.5)-w-.5)/ax,(Math.abs(v-.5)-d-.5)/az,
        (Math.abs(h-.5)-k-.5)/ay,(Math.abs(u-v)-w-d)/(ax+az),
        (Math.abs(h-u)-k-w)/(ay+ax),(Math.abs(h-v)-k-d)/(ay+az));
      if(gap>=.207)continue;
      const fx=sx*(b.x-x)-b.w,fz=sz*(b.z-z)-b.d;
      if(Math.max(fx,fz)<.045)continue;
      const across=fx>0&&(fz<=0||fx*ax>fz*az);
      // Clip only in front of this crossing. A plane extended across
      // the entire floor would erase the opposite side of an L-shaped hall.
      const nx=across?sx:0,nz=across?0:sz;
      const value=ease((.207-gap)/.153);
      const offset=nx*b.x+nz*b.z-(across?b.w:b.d);
      const start=clamp(Math.max(u-w,v-d,h-k))*Math.hypot(dx,dz);
      planes.push({plane:[nx,nz,offset,value],start});
    }
    if(!planes.length)return null;
    planes.sort((a,b)=>b.plane[3]-a.plane[3]||a.start-b.start);
    return {x,z,planes:planes.slice(0,6)};
  }
  // In solid-wall mode sweep from the subject towards the lens. A little
  // padding keeps the near clip rectangle on the room side of a jamb.
  function clearance(x,y,z,back,limit,seat){
    const ix=1/(back[0]||1e-9),iy=1/(back[1]||1e-9),iz=1/(back[2]||1e-9);
    const ax=Math.abs(ix),ay=Math.abs(iy),az=Math.abs(iz);
    let available=limit;
    for(const b of stops){
      if(b===seat)continue;
      const bottom=b.bottom||0,top=b.top;
      const u=(b.x-x)*ix,v=(b.z-z)*iz,h=((bottom+top)*.5-y)*iy;
      const w=(b.w+.105)*ax,d=(b.d+.105)*az,k=((top-bottom)*.5+.086)*ay;
      const near=Math.max(u-w,v-d,h-k);
      if(near>=available)continue;
      const far=Math.min(u+w,v+d,h+k);
      if(far>Math.max(near,.03))available=Math.max(0,near);
    }
    return available;
  }
  function camera(dt,aspect){
    if(game.active&&!orbit.first){
      // Look at the actual display from the player's side of the desk.
      const eye=[-1.386,1.124,-1.869],matrix=view(eye,[1,0,0]);
      const tan=Math.max(.282,.548/aspect)/.779,angle=2*Math.atan(tan);
      const projection=(near,far)=>times(perspective(angle,aspect,near,far),matrix);
      return {eye,first:true,view:matrix,lens:[aspect*tan,tan,0],vp:projection(.046,32),far:projection(6,4800)};
    }
    const {yaw,pitch,zoom}=orbit;
    const sit=hero.seat,down=sit?.down||0;
    const lie=sit?.rest||0,settle=ease((lie-.28)/.72);
    const x=sit?sit.x+sin(hero.yaw)*.075*down*(1-settle)+.366*sit.relax:hero.x;
    const z=sit?sit.z+cos(hero.yaw)*.075*down*(1-settle):hero.z;
    const compact=sit?.place.kind==='wc';
    const height=.92+((sit?.place.seat||.409)-.675)*down+.095*settle+.069*(sit?.relax||0)+.263*(sit?.typing||0);
    const back=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const head=1.445-.336*down;
    const aim=d=>mix(height,head,clamp((2.03-d)/1.41)*(1-settle)*(compact?.16:1));
    const limit=(d,y)=>back[1]>0?Math.min(d,(2.75-y)/back[1]):
      back[1]<0?Math.min(d,(.18-y)/back[1]):d;
    const auto=orbit.mode==='auto'&&!game.active;
    let first=orbit.first&&!game.active;
    let focus=aim(zoom),distance=limit(zoom,focus);
    if(auto&&!first){
      const seat=sit?.place.solid;
      let free=clearance(x,focus,z,back,distance,seat);
      // Two thresholds prevent repeated switches along a door edge.
      // Pull in immediately at a wall and ease back out as space opens.
      if(boom<free)free=mix(boom,free,1-Math.exp(-dt*6));
      focus=aim(free);
      free=clearance(x,focus,z,back,limit(free,focus),seat);
      inside=free<Math.min(zoom,inside?1.08:.81)-.0001;
      first=inside;
      boom=inside?Infinity:free;
      distance=free;
    }else{
      inside=false;boom=Infinity;
    }
    if(first){distance=0;focus=mix(height,head,1-settle)}
    const eye=[x+distance*back[0],focus+distance*back[1],z+distance*back[2]];
    const cut=first||auto?null:obstruction(x,z,focus+.233,eye,sit?.place.solid);
    // A slight off-axis composition on phones leaves the skyline in view.
    const portrait=clamp((.78-aspect)/.32);
    const deskView=(sit?.typing||0)*portrait;
    const windowView=(sit?.relax||0)*portrait;
    const fov=(first?66:(compact?70:52)+16*portrait+settle*portrait*21
      +8*(sit?.relax||0)+8*(sit?.typing||0)+3*deskView+26*windowView)*PI/180;
    const matrix=view(eye,back),tan=Math.tan(fov/2);
    const offset=first?0:portrait*.255*(1-settle)+.042*deskView-.242*windowView;
    function cameraMatrix(near,far){
      const p=perspective(fov,aspect,near,far);
      p[8]=-offset;
      return times(p,matrix);
    }
    return {eye,first,cut,view:matrix,lens:[aspect*tan,tan,offset],
      vp:cameraMatrix(.046,32),far:cameraMatrix(6,4800)};
  }
  return {move:advance,camera,hero,orbit,places,reset,locate,canSit,interact,play,recline,nearest,takeSeat,shiftSeat,face};
};
