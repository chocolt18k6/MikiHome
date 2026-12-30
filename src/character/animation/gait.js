'use strict';
// Shortest rotation from one bone direction to another.
Apt.aim=(from,to)=>{
  const {unit,cross,dot}=Apt;
  const u=unit(from),v=unit(to),[x,y,z]=cross(u,v),k=1/(1+dot(u,v));
  return [1-k*(y*y+z*z),k*x*y+z,k*x*z-y,0,
    k*x*y-z,1-k*(x*x+z*z),k*y*z+x,0,
    k*x*z+y,k*y*z-x,1-k*(x*x+y*y),0,0,0,0,1];
};
// 30 samples span two steps. The release player interpolates these
// poses cubically. World units throughout the controller are metres.
Apt.stride={frames:30,length:.95,contact:.2345};
Apt.pitch=a=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1];
Apt.footstep=(side,t,ankle)=>{
  const {PI,sin,pitch,times,rotation,transform,sub,add,stride}=Apt;
  // Heel contact, weight acceptance, full support, heel lift, toe-off,
  // passing and deceleration. The roll pivots are on the shoe sole.
  const degrees=[-11,-8.4,-4,-.9,0,0,0,0,0,0,0,.2,1,2.7,5.55,9.7,14.8,20.3,
    25.5,29.6,32.3,32.5,29.7,24.7,18.1,10.7,3.2,-3.35,-8.1,-10.8];
  const a=degrees[t]*PI/180;
  const swing=t>17;
  const u=swing?(t-17)/13:0;
  const pass=sin(PI*u)**2;
  const yaw=rotation(side*(.052+.016*pass));
  const roll=pitch(a);
  const shoe=times(yaw,roll);
  const along=stride.length/stride.frames;
  const x=side*.028;
  if(!swing){
    // Move the planted shoe back by exactly the distance travelled by
    // the actor. As it rolls, hold the heel or ball fixed instead.
    // This loafer has a rounded toe. As the heel rises the effective
    // pivot rolls from the ball onto the tip, not an imaginary flat sole.
    const pin=[0,-ankle[1],(a<0?-.052:.091)-ankle[2]];
    const shift=transform(yaw,sub(pin,transform(roll,pin,0)),0);
    if(a>0){
      for(const [dy,dz] of [[.001,.0093],[.00665,.0333]]){
        const change=Math.atan2(dy,dz);
        if(a<=change)break;
        const arc=[0,dy,dz];
        const d=sub(transform(pitch(change),arc,0),transform(roll,arc,0));
        const extra=transform(yaw,d,0);
        for(let i=0;i<3;i++)shift[i]+=extra[i];
      }
    }
    const target=add([x,ankle[1],stride.contact-t*along],shift);
    return {target,shoe};
  }
  // Swing in a low arc. Move the knee through before the lower leg
  // extends, leaving clearance between the two shoes at crossover.
  const forward=[-.268,-.250,-.214,-.163,-.104,-.039,.028,.093,.150,.192,.215,.222];
  const height=[.157,.170,.178,.179,.174,.165,.154,.142,.131,.123,.120,.118];
  return {target:[x+side*.031*pass,height[t-18],forward[t-18]],shoe};
};
// Preserve both segment lengths and the captured bend plane, even
// when a transition needs to pin a different point on the sole.
Apt.fitLeg=(matrix,place,leg,a)=>{
  const {add,sub,mul,dot,unit,transform,aim,times}=Apt;
  const {upper,lower,target,thigh,shin,shoe,sole}=leg;
  const line=sub(target,a),r=Math.hypot(...line),v=unit(line);
  const along=(dot(upper,upper)-dot(lower,lower)+r*r)/(2*r);
  const bend=transform(aim(add(upper,lower),line),upper,0);
  let pole=unit(sub(bend,mul(v,dot(v,bend))));
  if(leg.aim){
    const forward=unit(sub(leg.aim,mul(v,dot(v,leg.aim))));
    pole=unit(add(mul(pole,1-leg.turnWeight),mul(forward,leg.turnWeight)));
  }
  const lift=Math.sqrt(Math.max(0,dot(upper,upper)-along*along));
  const knee=add(a,add(mul(v,along),mul(pole,lift)));
  place(thigh,times(aim(upper,sub(knee,a)),matrix(thigh)),a);
  place(shin,times(aim(lower,sub(target,knee)),matrix(shin)),knee);
  place(shoe,sole,target);
};
// Re-pose a private copy of both motion palettes once, before the release
// player's interpolation, cloth drivers, sole tracking and shadow passes.
Apt.relaxMotion=(clips,order,indexOf)=>{
  const {PI,tau,cos,sin,unit,add,sub,mul,dot,cross,times,rotation,transform}=Apt;
  const bind=new Map(order.map(([i,parent,x,y,z])=>[i,[x,y,z]]));
  const id=name=>16*indexOf(name);
  const stride=order.length*16;
  const direction=(m,v)=>transform(m,v,0);
  const roll=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1];
  const aim=Apt.aim;
  // Side bend, pitch, twist and follow-through at each level. The head
  // keeps the original gaze instead of repeating the shoulder rotation.
  const spine=[
    ['Hips',-.062,-.008,-.138,0],['Spine',-.037,-.016,-.056,.10],
    ['Chest',.004,-.028,.019,.16],['UpperChest',.019,-.021,.074,.235],
    ['Neck',.009,-.006,.026,.285],['Head',.003,.001,0,0]
  ].map(([name,lean,pitch,twist,lag])=>({i:id(name),lean,pitch,twist,lag,residual:name==='Head'?.28:.13}));
  const clavicles=[id('Clavicle.R'),id('Clavicle.L')];
  const root=id('Root'),hips=id('Hips');
  const legs=[-1,1].map(side=>{
    const joint=n=>id(n+(side>0?'.L':'.R'));
    return {side,thigh:joint('Thigh'),shin:joint('Shin'),shoe:joint('Foot')};
  });
  // Contact, down, passing and high points over a single step.
  const height=[.8203,.820,.8207,.822,.8245,.8285,.8325,.835,.836,.835,.833,.8305,.827,.8238,.8218];
  const legJoints=new Set(legs.flatMap(l=>[l.thigh,l.shin,l.shoe]));
  const fingerCurl={Index:.021,Middle:.064,Ring:.119,Little:.17,Thumb:0};
  for(const name of ['tide','walk']){
    const clip=clips[name],walking=name==='walk';
    const palette=clip.matrices.slice();
    for(let f=0;f<clip.frames;f++){
      const frame=palette.subarray(f*stride,(f+1)*stride);
      const matrix=i=>frame.subarray(i,i+16);
      const point=i=>transform(matrix(i),bind.get(i));
      // Reconstruct each skin matrix around its own bind-space joint head.
      function place(i,rot,head){
        const m=matrix(i);
        m.set(rot);
        m.set(sub(head,direction(m,bind.get(i))),12);
      }
      const phase=tau*f/Apt.stride.frames,breath=tau*f/clip.frames;
      // Left foot forward is positive. Blend measured foot separation
      // with its fundamental to avoid following the toe flick at lift-off.
      const separation=walking?(point(legs[1].shoe)[2]-point(legs[0].shoe)[2])/.455:0;
      const reach=lag=>.68*cos(phase-.13-lag)+.32*(separation*cos(lag)+sin(phase-.13)*sin(lag));
      if(walking){
        const base=point(hips),support=sin(phase-.137);
        // Dwell over the support leg slightly longer than at crossover.
        const weight=support*(1+.155*(1-support*support));
        const origin=[.0353*weight,height[f%15]-.0016*weight*weight,-.005+.184*(base[2]+.005)];
        const corrections=new Map();
        for(const {i,lean,pitch,twist,lag,residual} of spine){
          const m=matrix(i),up=direction(m,[0,1,0]);
          // Sustain the hip on the support side, recover through
          // the waist, then let the ribcage and shoulders follow.
          const swing=.67*weight+.33*sin(phase-.17-1.55*lag);
          const tilt=lean*(i===hips?1.54:lean<0?1.68:1.18);
          const axis=[tilt*swing+up[0]*residual,1,pitch+up[2]*residual];
          const align=aim(up,axis);
          const leveled=times(align,m);
          const originalYaw=Math.atan2(leveled[8],leveled[10]);
          const arc=twist*(i===hips?1.38:1.23)*reach(lag*1.46);
          const yaw=twist===0?0:.92*(arc-originalYaw);
          corrections.set(i,times(rotation(yaw),align));
        }
        // Lower and open both shoulders. A small glide at the clavicle
        // precedes the swing of the upper arm, elbow and wrist.
        const thorax=corrections.get(id('UpperChest'));
        for(let k=0;k<2;k++){
          const glide=times(rotation(.009*reach(.28)),roll((1-2*k)*.052+.012*sin(phase-.31)));
          corrections.set(clavicles[k],times(glide,thorax));
        }
        const pelvis=times(corrections.get(hips),matrix(hips));
        const poses=legs.map(({side,thigh,shin,shoe})=>{
          const hip=point(thigh),knee=point(shin),foot=point(shoe);
          const upper=sub(knee,hip),lower=sub(foot,knee);
          const offset=direction(pelvis,sub(bind.get(thigh),bind.get(hips)));
          const t=(f+(side>0?0:15))%30;
          const {target,shoe:sole}=Apt.footstep(side,t,bind.get(shoe));
          const [dx,,dz]=sub(target,add(origin,offset));
          const length=Math.hypot(...upper)+Math.hypot(...lower)-.001;
          origin[1]=Math.min(origin[1],target[1]-offset[1]+Math.sqrt(length*length-dx*dx-dz*dz));
          return {thigh,shin,shoe,upper,lower,target,offset,sole};
        });
        // Move the root once. Hair, clothing and collarbones inherit the
        // same world-space change as their parent, retaining local motion.
        place(root,matrix(root),add(point(root),sub(origin,base)));
        for(const [i,parent] of order){
          if(parent<0||legJoints.has(i))continue;
          const correction=corrections.get(i)||corrections.get(parent);
          if(!correction)continue;
          corrections.set(i,correction);
          place(i,times(correction,matrix(i)),transform(matrix(parent),bind.get(i)));
        }
        for(const leg of poses)Apt.fitLeg(matrix,place,leg,add(origin,leg.offset));
      }
      const chest=matrix(id('UpperChest'));
      const arms=new Map();
      for(const side of [-1,1]){
        const suffix=side>0?'.L':'.R',joint=n=>id(n+suffix);
        const arm=joint('UpperArm'),lower=joint('Forearm'),hand=joint('Hand');
        const delta=(a,b)=>sub(bind.get(b),bind.get(a));
        const wave=lag=>walking?-side*reach(lag):sin(2*breath+.38*side-lag);
        // Let the elbow extend on the backswing and fold on the
        // forward swing. Leave extra room for the bag on her right.
        const space=side<0?.038:0;
        const lead=wave(walking?.345:.26),follow=wave(walking?.687:.515);
        const pass=walking?.026*(1-follow*follow):0;
        const swing=walking?lead*(side>0?.190:.176)*.88:.028*lead;
        const elbow=walking?follow*(side>0?.340:.304):.024*follow;
        const u=[side*((walking?.195:.297)+space+.55*pass+.014*lead),-1,-.111+swing];
        const l=[side*((walking?.361:.335)+space+pass-.020*follow),-1,.189+elbow+(walking?.038-.042*follow:0)];
        const palm=[side*(.115+.034*wave(.68)-(walking?.063*wave(.92):0)),-1,.103+wave(walking?.93:.72)*(walking?.284:.025)];
        const upper=delta(arm,lower),forearm=delta(lower,hand);
        const wrist=delta(hand,joint('Middle1'));
        const pose=(v,target)=>times(chest,aim(v,target));
        arms.set(arm,pose(upper,u));
        arms.set(lower,pose(forearm,l));
        arms.set(joint('Elbow'),pose(add(unit(upper),unit(forearm)),add(unit(u),unit(l))));
        const fingers=times(pose(wrist,palm),rotation(-side*(walking?.201:.092)));
        arms.set(hand,fingers);
        for(const [finger,curl] of Object.entries(fingerCurl)){
          for(let k=1;k<=3;k++){
            const a=curl+(k-1)*(finger==='Thumb'?.019:.039)+.018*wave(.77);
            arms.set(joint(finger+k),times(fingers,roll(-side*a)));
          }
        }
        if(side<0)arms.set(joint('Underarm'),matrix(id('Chest')));
      }
      for(const [i,parent] of order){
        const rot=arms.get(i);
        if(rot)place(i,rot,transform(matrix(parent),bind.get(i)));
      }
    }
    clip.matrices=palette;
  }
};

// The bend shares the walk clock. Its zero is the nearest supporting
// heel strike. Samples before the cue and after the turn are straight,
// so the entry and exit footprints coincide with the regular cycle.
Apt.walkBend=(phase,start,delta,scale=1)=>{
  const {PI,sin,cos,mix,clamp,rotation,transform,stride,add,sub}=Apt;
  const ds=stride.length/stride.frames;
  const index=Math.floor((phase+7)/15),cue=phase-15*index;
  const end=32,exit=40;
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  // If the inside shoe is currently planted, let the outside leg pass
  // before committing the pelvis to the turn.
  const first=index%2===0?1:-1;
  const entry=Math.max(cue,first===Math.sign(delta)?6.7:0);
  const part=f=>clamp((f-entry)/(end-entry));
  const angle=f=>start+delta*ease(part(f));
  const points=[];
  let x=0,z=0;
  // Shorten the strides through the apex, without ever stopping.
  for(let j=-31;j<=exit+6;j++){
    points[j+31]=[x,0,z];
    const f=j+.5,a=angle(f),curve=sin(PI*part(f));
    const distance=ds*(1-.54*curve)*(1-(1-scale)*Math.min(1,curve*5));
    x+=sin(a)*distance;z+=cos(a)*distance;
  }
  const point=f=>{
    const i=Math.floor(f)+31;
    return points[i].map((n,j)=>mix(n,points[i+1][j],f-Math.floor(f)));
  };
  const marks=new Map();
  for(const strike of [-30,-15,0,15,30,45,60]){
    const side=strike%30===0?first:-first;
    const middle=strike===15;
    const f=middle?22:strike<=0?strike:end;
    const heading=angle(f);
    const width=middle?.062:.028;
    const center=add(point(f),transform(rotation(heading),
      [side*width,0,middle?.015:stride.contact+(strike-f)*ds],0));
    marks.set(strike,{center,heading});
  }
  return {cue,at:cue,base:15*index,point,angle,marks,part,ease,delta,end,exit};
};
// A turn from rest has one opening step and one follow-through. The
// heels unweight as the forefeet pivot. In particular the second shoe
// must be out of the landing footprint before the first one takes load.
Apt.pivotFoot=(plan,side,base,toe,end=base,finalToe=toe)=>{
  const {mix,clamp,PI,sin,transform,times,rotation,pitch,add,sub}=Apt;
  const {delta,rotation:turned,progress:t}=plan;
  const dir=Math.sign(delta)||1,leading=side===dir;
  const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
  const wind=smooth((Math.abs(delta)-1.03)/1.6);
  const u=leading?clamp((t-.105)/.372):clamp((t-.51)/.412);
  const sway=sin(PI*u)**2;
  const turnIn=leading?smooth(u):smooth((t-.16)/.345);
  const turnOut=leading?smooth((t-.493)/.344):smooth(u);
  const mid=mix(leading?delta+finalToe:toe,delta*.5+side*.155,wind);
  const yaw=mix(toe,mid,turnIn)+(delta+finalToe-mid)*turnOut;
  const swivel=yaw-turned;
  const onBall=smooth((t-.055)/.105)*(1-smooth((t-.84)/.106));
  const lift=.101*wind*onBall;
  // A point on the sole just behind the toe is stationary during the
  // supported rotation. In the air it traces a shallow outward arc.
  const pin=[0,-base[1],.10116];
  const a=add(base,transform(rotation(toe),pin,0));
  const b=transform(rotation(delta),add(end,transform(rotation(finalToe),pin,0)));
  const path=a.map((v,i)=>mix(v,b[i],smooth(u)));
  const arc=transform(rotation(yaw),[side*.048*sway,.037*sway,.065*sway],0);
  const sole=times(rotation(swivel),pitch(lift+.12*(1-2*u)*sway));
  const target=sub(transform(rotation(-turned),add(path,arc),0),transform(sole,pin,0));
  if(plan.align){
    // The sofa turn begins one stride closer to the cushion on the
    // supporting side. The other foot stays put until the opening step.
    const {step,advance,dx,yaw}=plan.align;
    const placement=leading?smooth(u):smooth(advance);
    const d=dx*(placement-step);
    target[0]+=Math.cos(yaw)*d;
    target[2]+=sin(yaw)*d;
    if(!leading){
      const open=side*.034*placement*(1-smooth(u))*(1-wind);
      target[0]+=Math.cos(turned)*open;
      target[2]+=sin(turned)*open;
      target[1]+=.033*sin(PI*advance)**2;
    }
  }
  return {target,sole,swivel};
};
// The standing pose has the right foot slightly ahead. Start there in
// the stride, holding that foot through the first left heel strike.
Apt.stepRig=(order,indexOf,rest)=>{
  const {add,sub,transform,times,rotation,pitch,clamp,mix,PI,sin,stride}=Apt;
  const bind=new Map(order.map(([i,parent,...p])=>[i,p]));
  const legs=[-1,1].map(side=>{
    const joint=n=>16*indexOf(n+(side>0?'.L':'.R'));
    return {side,thigh:joint('Thigh'),shin:joint('Shin'),shoe:joint('Foot')};
  });
  const at=(data,i)=>transform(data.subarray(i),bind.get(i));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const lerp=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
  const yaw=m=>Math.atan2(-m[2],m[0]),tilt=m=>Math.atan2(m[6],m[5]);
  const hips=16*indexOf('Hips');
  function soleHeight(data,shoe){
    const [x]=bind.get(shoe),m=data.subarray(shoe);
    let floor=Infinity;
    for(const [z,y] of [[-.052,0],[.091,0],[.1003,.001],[.1336,.00765]])
      floor=Math.min(floor,transform(m,[x,y,z])[1]);
    return floor;
  }
  const perFrame=stride.length/stride.frames;
  const support=(stride.contact-at(rest,legs[0].shoe)[2])/perFrame;
  const start=stride.frames/2+support;
  const landing=(stride.frames-start)*perFrame;
  // Walking blends are measured in metres. Stopping blends use seconds
  // so a character blocked by furniture can still finish the last step.
  function apply(frame,blend,walking){
    const {pose,elapsed,duration,phase}=blend;
    const progress=elapsed/duration;
    const matrix=i=>frame.subarray(i,i+16);
    if(blend.resume){
      // During an interrupted stop the feet may be on either side of
      // the body. Keep the blended leg angles and support the body on
      // the lowest point of the rolling soles.
      const floor=Math.min(...legs.map(({shoe})=>soleHeight(frame,shoe)));
      for(let i=13;i<frame.length;i+=16)frame[i]-=floor;
      return;
    }
    function place(i,m,p){
      matrix(i).set(m);
      matrix(i).set(sub(p,transform(m,bind.get(i),0)),12);
    }
    let drop=0;
    let rightFirst=phase%stride.frames<stride.frames/2;
    if(!walking){
      const gap=soleHeight(pose,legs[0].shoe)-soleHeight(pose,legs[1].shoe);
      if(Math.abs(gap)>.0005)rightFirst=gap>0;
      // The player's generic crossfade lifts the root to clear both
      // feet. Here IK handles clearance. Finish rising after the second
      // foot releases, so an extended leading knee does not snap back.
      const h=at(pose,hips)[1];
      const rise=.10*ease(progress*2)+.90*ease((progress-.455)/.545);
      drop=at(frame,hips)[1]-mix(h,at(rest,hips)[1],rise);
    }
    const poses=legs.map(leg=>{
      const {shoe,side,shin,thigh}=leg;
      const hip=at(frame,thigh),knee=at(frame,shin),ankle=at(frame,shoe);
      const upper=sub(knee,hip),lower=sub(ankle,knee);
      const from=at(pose,shoe),old=pose.subarray(shoe);
      let target,sole;
      if(walking&&side<0){
        const t=support+elapsed/perFrame;
        const i=Math.floor(t),p=bind.get(shoe);
        const a=Apt.footstep(side,i,p),b=Apt.footstep(side,i+1,p);
        const join=ease((t-17)/5);
        // Keep the wider stance until the support shoe leaves the floor.
        const offset=sub(from,at(rest,shoe));
        offset[0]=from[0]+.028;
        target=add(lerp(a.target,b.target,t-i),offset.map(d=>d*(1-join)));
        const angle=mix(tilt(a.shoe),tilt(b.shoe),t-i);
        sole=times(rotation(mix(yaw(old),yaw(matrix(shoe)),join)),pitch(angle+tilt(old)*(1-join)));
      }else if(walking&&elapsed<landing){
        const end=Apt.footstep(side,0,bind.get(shoe));
        const u=elapsed/landing,w=ease(u),arc=sin(PI*u)**2;
        target=lerp(from,end.target,w);
        target[0]+=.018*arc;
        target[1]+=.039*arc;
        target[2]+=landing*w-elapsed;
        sole=times(rotation(mix(yaw(old),yaw(end.shoe),w)),
          pitch(mix(tilt(old),tilt(end.shoe),w)+.21*arc));
      }else if(!walking){
        // Land the free leg first. Only then gather the trailing foot,
        // keeping at least one sole in contact throughout the stop.
        const first=rightFirst===(side<0);
        const u=clamp(progress*2-(first?0:1)),w=ease(u);
        const end=at(rest,shoe),idle=rest.subarray(shoe);
        target=lerp(from,end,w);
        target[1]+=Math.min(.036,Math.hypot(...sub(end,from))*.19)*sin(PI*u)**2;
        sole=times(rotation(mix(yaw(old),yaw(idle),w)),pitch(tilt(old)*(1-w)));
      }else return null;
      const [x,y,z]=sub(hip,target);
      const length=Math.hypot(...upper)+Math.hypot(...lower)-.00045;
      drop=Math.max(drop,y-Math.sqrt(Math.max(0,length*length-x*x-z*z)));
      return {...leg,hip,upper,lower,target,sole};
    });
    if(drop!==0)for(let i=13;i<frame.length;i+=16)frame[i]-=drop;
    for(const leg of poses){
      if(!leg)continue;
      leg.hip[1]-=drop;
      Apt.fitLeg(matrix,place,leg,leg.hip);
    }
  }
  // Follow the same rise, roll and toe clearance as a normal walk.
  // Interpolate between two fixed footprints only during the swing.
  function corner(frame,p){
    const f=p.at,theta=p.angle(f),local=rotation(-theta);
    const matrix=i=>frame.subarray(i,i+16);
    const set=(i,m,head)=>{
      matrix(i).set(m);
      matrix(i).set(sub(head,transform(m,bind.get(i),0)),12);
    };
    const center=p.point(f),curve=sin(PI*p.part(f));
    const blend=p.ease((f-p.cue)/Math.min(5,15-p.cue))*(1-p.ease((f-p.end)/(p.exit-p.end)));
    const poses=legs.map(leg=>{
      const {side,shoe,thigh,shin}=leg;
      const t=(p.base+f+(side>0?0:15)+30)%30;
      const strike=Math.round(f-t),a=p.marks.get(strike),b=p.marks.get(strike+30);
      const u=clamp((t-17)/13),w=ease(u),arc=sin(PI*u)**2;
      const heading=mix(a.heading,b.heading,w),swivel=heading-theta;
      const hip=at(frame,thigh),knee=at(frame,shin),foot=at(frame,shoe);
      // Remove the straight displacement from this sample, retaining
      // only the roll about heel/forefoot and the arc of the free leg.
      const roll=sub(foot,[side*.028,0,stride.contact-t*perFrame+w*stride.length]);
      const base=transform(local,sub(lerp(a.center,b.center,w),center),0);
      const moved=add(base,transform(rotation(swivel),roll,0));
      // A straight chord cuts across the planted shoe. Bring the free
      // foot round the outside of the arc, then reach for its next mark.
      const pass=ease((t-17)/3.9)*ease((30-t)/4);
      moved[0]=mix(moved[0],side*(.080+.027*curve),pass);
      moved[1]+=.012*curve*arc;
      moved[2]=mix(moved[2],foot[2]*(strike===-15?.54:.70),pass);
      // Blend only in flight. Once the heel lands, its whole footprint
      // stays in the same world coordinates through toe-off.
      const amount=mix(1,blend,ease((t-17)/2)*ease((30-t)/2));
      const target=lerp(foot,moved,amount);
      const sole=times(rotation(swivel*amount*(1-.78*pass)),matrix(shoe));
      const aim=transform(rotation(.36*swivel*(1-.78*pass)),[side*.095,0,1],0);
      return {...leg,upper:sub(knee,hip),lower:sub(foot,knee),target,sole,hip,aim,turnWeight:curve*.78};
    });
    const shift=[.011*Math.sign(p.delta)*curve,-.005*curve,0];
    for(const {upper,lower,hip,target} of poses){
      const [x,y,z]=sub(add(hip,shift),target);
      const reach=Math.hypot(...upper)+Math.hypot(...lower)-.0006;
      shift[1]-=Math.max(0,y-Math.sqrt(Math.max(0,reach*reach-x*x-z*z)));
    }
    for(let i=12;i<frame.length;i+=16)for(let j=0;j<3;j++)frame[i+j]+=shift[j];
    for(const leg of poses)Apt.fitLeg(matrix,set,leg,add(leg.hip,shift));
    const trail=.078*Math.sign(p.delta)*curve;
    rotateBranch(frame,left,pitch(-trail));
    rotateBranch(frame,right,pitch(trail));
  }
  function pivot(frame,p){
    const {progress:t,delta}=p;
    const direction=Math.sign(delta),envelope=sin(PI*t);
    const support=-direction*(ease(t/.22)-2*ease((t-.26)/.40)+ease((t-.69)/.31));
    const wind=ease((Math.abs(delta)-1.03)/1.6);
    const matrix=i=>frame.subarray(i,i+16);
    const set=(i,m,head)=>{
      matrix(i).set(m);
      matrix(i).set(sub(head,transform(m,bind.get(i),0)),12);
    };
    const center=at(frame,hips);
    const offset=[.037*support-center[0]*envelope-.024*wind*envelope*envelope,
      -.006*envelope-.004*support*support,-.067*wind*envelope*envelope];
    const plans=legs.map(leg=>{
      const {side,shoe,thigh,shin}=leg;
      const base=at(rest,shoe),toe=yaw(rest.subarray(shoe));
      const {target,sole,swivel}=Apt.pivotFoot(p,side,base,toe);
      const hip=at(frame,thigh),knee=at(frame,shin);
      const upper=sub(knee,hip),lower=sub(at(frame,shoe),knee);
      const aim=transform(rotation(.52*swivel),[side*.043,0,1],0);
      return {...leg,upper,lower,hip,sole,target,aim,turnWeight:Math.min(1,3*envelope)};
    });
    for(const {upper,lower,hip,target} of plans){
      const [x,y,z]=sub(add(hip,offset),target);
      const reach=Math.hypot(...upper)+Math.hypot(...lower)-.0003;
      offset[1]-=Math.max(0,y-Math.sqrt(Math.max(0,reach*reach-x*x-z*z)));
    }
    for(let i=12;i<frame.length;i+=16)for(let k=0;k<3;k++)frame[i+k]+=offset[k];
    for(const leg of plans)Apt.fitLeg(matrix,set,leg,add(leg.hip,offset));
    // Soften the upper body's lateral motion and let the arms trail
    // the shoulder line while the pelvis changes direction.
    const lean=.022*support,c=Math.cos(lean),s=sin(lean);
    rotateBranch(frame,spine,[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]);
    for(const [side,arm] of [[1,left],[-1,right]]){
      const drag=.106*direction*envelope+.032*support;
      rotateBranch(frame,arm,pitch(-side*drag));
    }
  }
  // Rotate each subtree around its joint. The upper body leads the
  // pelvis slightly, and the gaze reaches the new heading first.
  const [spine,neck,left,right]=['Spine','Neck','UpperArm.L','UpperArm.R'].map(n=>{
    const base=16*indexOf(n),branch=new Set([base]);
    for(const [i,j] of order)if(branch.has(j))branch.add(i);
    return {base,branch};
  });
  function rotateBranch(frame,{base,branch},m){
    const center=at(frame,base),delta=sub(center,transform(m,center));
    for(let i=0;i<3;i++)m[12+i]=delta[i];
    for(const i of branch)frame.set(times(m,frame.subarray(i,i+16)),i);
  }
  function steer(frame,angle){
    rotateBranch(frame,spine,rotation(angle*.32));
    rotateBranch(frame,neck,rotation(angle*.68));
  }
  return {start,landing,release:(22-support)*perFrame,apply,steer,pivot,corner};
};

// Procedural two-link IK. All targets are expressed in actor space (+Z
// forward), so contact does not depend on the camera or the floor plan.
Apt.seatRig=(order,indexOf)=>{
  const {add,sub,mul,unit,dot,cross,transform,times,rotation,cos,sin,mix,clamp,PI}=Apt;
  const id=n=>indexOf(n)*16;
  const bind=new Map(order.map(([i,parent,...p])=>[i,p]));
  const hips=id('Hips'),root=id('Root'),head=id('Head');
  const step=x=>{x=clamp(x);return x*x*(3-2*x)};
  const pitch=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1];
  function spin(v,a){
    const [x,y,z]=unit(v),c=cos(a),s=sin(a),d=1-c;
    return [c+d*x*x,d*x*y+s*z,d*x*z-s*y,0,
      d*x*y-s*z,c+d*y*y,d*y*z+s*x,0,
      d*x*z+s*y,d*y*z-s*x,c+d*z*z,0,0,0,0,1];
  }
  function transpose(m){
    return [m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1];
  }
  function bend(a,b,upper,lower,pole){
    const d=sub(b,a),v=unit(d),r=Math.hypot(...d);
    const u2=dot(upper,upper),along=(u2-dot(lower,lower)+r*r)/(2*r);
    const off=unit(sub(pole,mul(v,dot(v,pole))));
    return add(mul(v,along),mul(off,Math.sqrt(Math.max(0,u2-along*along))));
  }
  const arms=[-1,1].map(side=>{
    const joint=n=>id(n+(side>0?'.L':'.R'));
    return {side,leg:joint('Thigh'),knee:joint('Shin'),foot:joint('Foot'),
      arm:joint('UpperArm'),elbow:joint('Elbow'),fore:joint('Forearm'),hand:joint('Hand'),finger:joint('Middle1')};
  });
  const diff=(a,b)=>sub(bind.get(b),bind.get(a));
  const spine=id('Spine'),chest=id('Chest'),top=id('UpperChest'),neck=id('Neck');
  const bag=id('Satchel');
  const plait=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'].map(id);
  // Rounded positive part with exact endpoints. At full extension the
  // two-bone solve otherwise amplifies every millimetre into a knee pop.
  const positive=(x,band)=>x<=-band?0:x>=band?x:(x+band)**2/(4*band);
  return (frame,s,seconds)=>{
    const {down,back,lean,hands,pivot,turn,place,rest,tuck=0,typing}=s;
    const idle=frame.slice(),old=i=>idle.subarray(i,i+16),mat=i=>frame.subarray(i,i+16);
    const breath=sin(seconds*1.58),settled=down*(1-lean);
    // Complete the approach on the outside foot and transfer the
    // weight across the open step, then lower onto the cushion.
    const direction=Math.sign(turn)||1;
    const sweep=sin(PI*pivot),wind=step((Math.abs(turn)-1.03)/1.6);
    const shift=-direction*(step(pivot/.22)-2*step((pivot-.26)/.40)+step((pivot-.69)/.31));
    const prepare=sin(PI*s.align);
    const settle=step((rest-.28)/.69);
    const recline=step((rest-.112)/.75);
    const twist=sin(PI*s.slide)*s.swivel;
    const lift=.018*step((rest-.03)/.23)+.014*sin(PI*tuck)**2;
    const stride=place.stand-place.depth;
    const dip=step((stride-.153)/.19)*.036*
      (sin(PI*s.exit)**2+sin(PI*s.step)**2*(s.stage==='turn'?1:0));
    const origin=[.033*shift+direction*.024*prepare-.024*wind*sweep*sweep,
      mix(.838,place.seat+.098,down)-.008*sweep-.005*prepare-.007*sin(PI*s.exit)**2+lift-dip,
      -back-.064*wind*sweep*sweep];
    if(s.home){
      const load=step((down-.865)/.135);
      const couch=place.kind==='sofa',floor=place.kind==='floor';
      const weight=step((tuck-.34)/.49);
      const curl=weight*(couch?.027:floor?.006:.012);
      origin[1]-=load*mix((floor?.012:s.foam*(couch?.79:.57))+curl,.005,step(rest/.83));
    }
    // Transfer weight to the supporting hand while drawing the legs up.
    // Let the shoulder line lead the head towards the skyline.
    const lookOut=.5-.5*cos(.53*seconds);
    const reach=step(tuck/.25)*(1-step((tuck-.50)/.36));
    const gaze=place.curl?0:step((tuck-.51)/.456)*(1-step(rest/.47));
    const leanSide=step((tuck-.49)/.43)*(1-recline)*(place.curl?.27:1);
    const fold=.50*lean-.043*settled+.134*reach-.299*leanSide+.247*typing;
    const delta=new Map(),rot=new Map();
    // Roll the pelvis back with the heels. The ribcage and head still
    // have their own absolute orientations, so the shoulders can lead.
    const draw=step((tuck-.084)/.367);
    const rockBack=draw*mix(.50,place.curl?.55:.37,step((tuck-.46)/.38));
    const waistAngle=mix(.134*lean-.021*down-.061*leanSide+.12*typing-rockBack,-PI*.5,recline);
    const waist=pitch(waistAngle);
    rot.set(root,waist);rot.set(hips,waist);
    rot.set(spine,times(rotation(.134*gaze),pitch(mix(.73*fold,-1.415,recline))));
    rot.set(chest,times(rotation(.287*gaze),pitch(mix(fold,-1.351,step((rest-.165)/.74))+.009*breath*settled)));
    rot.set(top,times(rotation(.056*sweep*Math.sign(turn)-.037*down+.056*twist+.478*gaze+.037*typing),
      pitch(mix(fold,-1.386,step((rest-.21)/.72))+.012*breath*settled)));
    rot.set(neck,times(rotation(.742*gaze),pitch(mix(fold*.61+.025*down,-1.462,settle))));
    const glance=.21*sweep*Math.sign(turn)+settled*(.079+.041*sin(seconds*.83))+.143*twist-.062*typing;
    const nod=mix(.28*lean+.037*down+.196*reach+.017*typing,.016-.085*lookOut,gaze);
    const nodPose=pitch(mix(nod,-1.428,settle)+.013*breath);
    const gazePose=rotation(mix(mix(glance,1.13+.203*lookOut,gaze),-.19,settle));
    rot.set(head,tuck>0?times(gazePose,nodPose):times(nodPose,gazePose));
    rot.set(bag,times(rotation(-.21*hands),pitch(mix(.075*lean-.32*hands-.165*leanSide+.171*typing,-1.53,recline))));
    // Turn the braid along the exposed side of the bolster instead of
    // carrying the full head rotation down the chain into the pillow.
    const fall=step((tuck-.521)/.336)*(1-step((rest-.235)/.243));
    if(fall>0){
      for(let j=0;j<plait.length-1;j++){
        const i=plait[j],v=diff(i,plait[j+1]);
        const free=times(rot.get(head),times(transpose(old(head)),old(i)));
        const from=unit(transform(free,v,0));
        const to=unit([-.59-.05*j,-.72+.044*j,.463-.065*j+.039*breath]);
        rot.set(i,times(Apt.aim(from,from.map((a,k)=>mix(a,to[k],fall))),free));
      }
    }
    const feet=[];
    for(const {side,leg,knee,foot} of arms){
      const height=bind.get(foot)[1]+(s.home&&place.kind==='floor'?.012:0);
      const initial=side>0?[.061,height,-.060]:[-.064,height,.032];
      const tucked=[side*.055+.021,height,side>0?-.074:.005];
      const shiftX=stride;
      let target,swivel=0,shoe;
      if(s.stage==='turn'){
        const plan={progress:pivot,delta:turn,rotation:s.rotation,
          align:{advance:s.align,dx:shiftX,step:s.step,yaw:-PI/2-turn+s.rotation}};
        const pose=Apt.pivotFoot(plan,side,initial,side*(side>0?.115:.091),tucked,side*.05);
        target=pose.target;swivel=pose.swivel;shoe=pose.sole;
      }else{
        const exit=clamp(2*s.exit-(side>0?1:0)),w=step(exit);
        const lift=.027*sin(PI*exit)**2;
        target=tucked.map((v,i)=>mix(v,initial[i],w));
        const rock=sin(PI*clamp(1.24*s.slide-(side>0?.24:0)));
        target[1]+=lift+.028*rock*rock;
        target[2]-=shiftX*(1-s.step-w);
        if(tuck>0)target[2]+=place.depth-back;
        shoe=rotation(side*(.05+.052*w));
      }
      feet.push({side,leg,knee,foot,target,swivel,shoe});
    }
    // Soften both knees before taking the step away from a seat. Solve a
    // common hip height from the two ankle targets, keeping the planted shoe
    // in place rather than shortening the step or stretching the shin.
    if(down<.24){
      let lowerBy=0;
      for(const {leg,knee,foot,target} of feet){
        const [x,y,z]=sub(add(origin,transform(waist,diff(hips,leg),0)),target);
        const reach=Math.hypot(...diff(leg,knee))+Math.hypot(...diff(knee,foot))-.005;
        const over=y-Math.sqrt(Math.max(0,reach*reach-x*x-z*z));
        lowerBy=Math.max(lowerBy,positive(over,.017));
      }
      origin[1]-=lowerBy*(1-step(down/.24));
    }
    s.hipHeight=origin[1];
    const wide=s.home&&place.kind==='daybed';
    const lapSupport=new Map();
    for(const {side,leg,knee,foot,target,swivel,shoe:sole} of feet){
      let shoe=sole;
      const start=add(origin,transform(waist,diff(hips,leg),0));
      const upper=diff(leg,knee),lower=diff(knee,foot);
      const axis=transform(rotation(swivel*.7),[-side*.052,0,1],0);
      if(s.home&&place.kind==='floor'){
        // The ankle can end above the hip on the rug. Rotate the knee
        // pole upwards before the hip crosses ankle height.
        const squat=step((down-.23)/.66);
        axis[1]=1.12*squat;axis[2]=1-.772*squat;
      }
      let thigh=bend(start,target,upper,lower,axis);
      let shin=sub(sub(target,start),thigh);
      if(tuck>0){
        // Swing the window-side heel up first. Preserve both segment
        // lengths while drawing the knees in, then lower the heels.
        const near=side<0;
        const swing=step((tuck-(near?.147:.085))/.323);
        const land=step((tuck-(near?.498:.456))/.338);
        const unfold=step((rest-(near?.218:.146))/.683);
        const angle=v=>Math.atan2(v[1],v[2]);
        const arc=(v,x,a)=>{
          const len=Math.sqrt(dot(v,v)-x*x);
          return [x,len*sin(a),len*cos(a)];
        };
        // A sofa is shallower than the window bench. Draw both heels
        // closer under the knees so their weight stays on the cushion.
        const hug=place.curl&&place.kind==='sofa';
        const finish=hug?(near?1.172:1.241):(near?.704:.942);
        const grounded=s.home&&place.kind==='floor';
        const up=grounded?mix(angle(thigh),finish,land):mix(mix(angle(thigh),1.142,swing),finish,land);
        const a=mix(up,(near?.103:.165)-(s.home?.046:0),unfold);
        thigh=arc(thigh,mix(thigh[0],side*mix(-.013,.006,unfold),swing),a);
        const x=mix(shin[0],side*mix(.019,.012,unfold),swing);
        const tilt=mix(mix(0,.43,swing),hug?.178:near?.59:.74,land);
        const heel=.109*cos(tilt)+.042*sin(tilt);
        const footGap=!s.home?.012:place.kind==='daybed'?-.009:place.kind==='floor'?0:-.006;
        const finalPitch=Math.asin(clamp((place.seat+footGap+heel-start[1]-thigh[1])/
          Math.sqrt(dot(shin,shin)-x*x),-.99,.99));
        const folded=grounded?finalPitch:mix(mix(angle(shin),-.722,swing),finalPitch,land);
        // The heels come to rest on the throw as the legs extend.
        shin=arc(shin,x,mix(folded,(near?-.126:-.185)+(s.home?.045:0),unfold));
        shoe=times(rotation(side*(.05+.12*unfold)),pitch(-mix(tilt,1.18,unfold)));
      }else if(rest>0){
        // Tuck and lift both feet before the heels pass the mattress edge.
        // Animate the directions of the two rigid segments separately,
        // so the chain cannot flip when it is almost straight.
        const lead=side>0?.024:0;
        const lift=step((rest-.093-lead)/.27),stretch=step((rest-.372-lead)/.49);
        const arc=(v,peak,end,width)=>{
          const a=Math.atan2(v[1],v[2]),b=mix(mix(a,peak,lift),end,stretch);
          const x=mix(v[0],side*width,lift),len=Math.sqrt(dot(v,v)-x*x);
          return [x,len*sin(b),len*cos(b)];
        };
        thigh=arc(thigh,.94,(side>0?.165:.103)-(s.home?.054:0),.006);
        shin=arc(shin,-.54,(side>0?-.24:-.18)+(s.home?.043:0),.012);
        shoe=times(rotation(side*(.05+.12*stretch)),pitch(-.94*lift-.24*stretch));
      }
      rot.set(leg,Apt.aim(upper,thigh));
      rot.set(knee,Apt.aim(lower,shin));
      rot.set(foot,shoe);
      // Land on the leg that was just solved, including the chair
      // slope and the different heights of the two tucked knees.
      const contactHeight=place.kind==='sofa'?(side>0?.033:.039):
        place.kind==='daybed'?(side>0?.054:.051):(side>0?.060:.067);
      // In free walk there is no second household arm / wrist pass.
      // Seat height and knee slope determine the remaining palm offset.
      const settlePalm=s.home?0:place.kind==='chair'?.0155:.006;
      lapSupport.set(side,{
        flat:add(add(start,mul(thigh,wide?(side>0?.583:.568):side>0?.658:.626)),[side*(wide?.052:.025),(side>0?.072:.074)+(wide?.006:0)-settlePalm,0]),
        raised:add(add(start,thigh),[side*.029,contactHeight,side>0?-.037:-.029])
      });
    }
    function poseArm(limb,a){
      const {side,arm,fore,elbow,hand,finger}=limb;
      const upper=diff(arm,fore),lower=diff(fore,hand);
      // Clear the hem first, then let the wrists drift in and settle
      // above the knees. A slight lag keeps the two hands asymmetric.
      const rug=s.home&&place.kind==='floor';
      // Keep the hands beside the hips on the way down to the rug. The
      // lap target would lift them up just as the elbow starts to brace.
      const h=(rug?.23:1)*clamp(hands-side*.048*sin(PI*hands));
      const close=step((h-.38)/.62);
      const target=add(origin,[side*(.254-.168*close+.015*sin(PI*h)),
        -.004+.144*h+.033*sin(PI*h)-.033*settled,.024+(.204+.009*side)*h+.103*lean]);
      const contact=step((h-.71)/.29)*step((down-.79)/.21);
      const {flat,raised}=lapSupport.get(side);
      for(let j=0;j<3;j++)target[j]=mix(target[j],flat[j],contact);
      if(place.kind==='chair'){
        // Fold the elbows in beside the backrest until the wrists have
        // cleared the top rail and the rim of the table.
        const avoid=(1-step(h/.61))*(s.stage==='turn'?step(s.align):1-step(s.exit));
        target[0]-=side*.061*avoid;
        target[1]+=.079*avoid;
        target[2]+=.089*avoid;
      }
      if(s.home&&place.kind==='floor'){
        // Reach to the rug beside the hip as the weight leaves the feet.
        const prop=step((down-(side>0?.271:.206))/.65);
        const beside=side>0?[.224,.0095,-.032]:[-.281,.0095,-.052];
        for(let j=0;j<3;j++)target[j]=mix(target[j],origin[j]+beside[j],prop);
        if(side<0){
          const open=step((down-.245)/.284)*(1-step(tuck/.203));
          target[0]-=.043*open;
          target[1]+=.028*open;
        }
      }
      if(typing>0){
        // Clear the lip of the desk before reaching for the mouse and keys.
        const pt=side>0?[.111,.304,.386]:[-.166,.305,.389];
        for(let j=0;j<3;j++)target[j]=mix(target[j],origin[j]+pt[j],typing);
        target[1]+=.12*sin(PI*typing)+.003*sin(seconds*7+side)*typing;
      }
      // Brace beside the hip during the seated turn. Let the forearms
      // settle on the bent legs with the fingers slightly staggered.
      const press=step(tuck/.213),lap=step((tuck-(side>0?.54:.613))/.32);
      if(tuck>0){
        const braceHeight=s.home?(place.kind==='floor'?.0045:place.curl?-.012:-.042):-.068;
        const support=side>0?[.213,braceHeight,-.034]:[-.21,braceHeight,-.064];
        for(let j=0;j<3;j++)target[j]=mix(target[j],mix(origin[j]+support[j],raised[j],lap),press);
        target[0]+=side*.059*sin(PI*lap);
        if(side<0){
          // Clear the purse on the way from the knee to the seat.
          // Unload the wrist first, then brace outside the right hip.
          const lift=sin(PI*press);
          target[0]-=.052*press*(1-lap)+.046*sin(PI*lap)+(rug?0:.107)*lift;
          target[1]+=(rug?0:.053)*lift;
          target[2]+=(rug?0:.034)*lift;
        }
        target[1]+=(rug?.003:.057)*sin(PI*press)+.113*sin(PI*lap);
      }
      const brace=step((rest-.015)/.26),release=step((rest-.39)/.47);
      // One palm takes the weight beside the hip. The free hand follows
      // the thigh and comes to rest across the waist.
      if(rest>0){
        const support=side>0?(tuck?[.23,-.041,-.044]:[.24,-.044,-.121]):s.home&&place.kind==='sofa'?[-.195,.225,.166]:[-.172,.201,.135];
        const relaxed=side>0?[.246,-.039,.021]:[-.122,.126,-.066];
        for(let j=0;j<3;j++)target[j]=mix(target[j],origin[j]+mix(support[j],relaxed[j],release),brace);
        if(side<0){
          const clear=step((rest-.154)/.24)*(1-step((rest-.62)/.22));
          target[0]-=.045*clear;target[1]+=.083*clear;
        }
        if(tuck>0){
          // Sweep outside the raised knee before reaching down to brace.
          const clear=sin(PI*brace);
          target[0]+=side*(side>0?.066:.042)*clear;
          target[1]+=(side>0?.082:.063)*clear;
        }
      }
      // Loading or releasing the bracing palm should change elbow flexion
      // gradually. A hard reach clamp produced an abrupt sideways kick.
      const dir=sub(target,a),limit=Math.hypot(...upper)+Math.hypot(...lower)-.003;
      const length=limit-positive(limit-Math.hypot(...dir),.039);
      const line=mul(unit(dir),length);
      const relax=lap*(1-brace);
      const part=bend(a,add(a,line),upper,lower,[side*(.53+(wide?1.94:0)*contact*(1-press)*(1-brace)+.63*brace+.67*press*(1-brace)-.38*relax),-.68+.44*release-.39*relax,-1+.96*release]);
      const forearm=sub(line,part);
      rot.set(arm,Apt.aim(upper,part));rot.set(fore,Apt.aim(lower,forearm));
      rot.set(elbow,Apt.aim(add(unit(upper),unit(lower)),add(unit(part),unit(forearm))));
      const wrist=diff(hand,finger),aim=[side*(.135-.55*close),-1+(.941+.16*contact)*close,.128+.86*h];
      if(s.home&&place.kind==='floor'){
        const prop=step((down-.36)/.636);
        for(let j=0;j<3;j++)aim[j]=mix(aim[j],[side*.47,-.165,.79][j],prop);
      }
      if(tuck>0){
        const reach=side>0?[-.527,-.191,.91]:[.467,-.169,.95];
        for(let j=0;j<3;j++)aim[j]=mix(aim[j],mix([.153*side,-.29,1][j],reach[j],lap),press);
      }
      if(rest>0){
        const pose=side>0?[.104,-.31,1]:[.88,-.096,.38];
        for(let j=0;j<3;j++)aim[j]=mix(aim[j],pose[j],brace);
      }
      if(typing>0){
        const palm=[.037*side,-.119,1];
        for(let j=0;j<3;j++)aim[j]=mix(aim[j],palm[j],typing);
      }
      if(!s.home)aim[1]-=contact*(1-press)*(1-brace)*(1-typing)*(place.kind==='chair'?.346:.275);
      const held=transform(old(hand),wrist,0);
      rot.set(hand,times(spin(aim,side*1.203*close),times(Apt.aim(held,aim),old(hand))));
    }
    for(const [i,parent] of order){
      const p=bind.get(i),at=i===root?sub(origin,transform(waist,bind.get(hips),0)):transform(mat(parent),p);
      for(const limb of arms)if(i===limb.arm)poseArm(limb,at);
      // Carry the captured local transforms of the fingers, hair, bows
      // and other accessories through their new parents.
      const r=rot.get(i);
      if(r)delta.set(i,times(r,transpose(old(i))));
      else delta.set(i,delta.get(parent));
      const m=mat(i);
      m.set(r||times(delta.get(i),old(i)));
      m.set(sub(at,transform(m,p,0)),12);
    }
    return idle;
  };
};
