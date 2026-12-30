'use strict';
// The loads come from the final pose, after the arm and leg solvers. Both
// sides of a contact use one height field in metres in the apartment frame.
Apt.pressureRig=(order,slot)=>{
  const {clamp,transform}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const points=['Hips','UpperChest','Head','Forearm.R','Forearm.L','Foot.R','Foot.L',
    'Hand.R','Hand.L'].map(name=>{
      const i=slot(name)*16;
      const p=order.find(b=>b[0]===i).slice(2);
      if(name==='Head')p[1]+=.085;
      return {i,p};
    });
  const data=new Float32Array(4*points.length),speed=new Float32Array(points.length);
  let cut=-1;
  return (frame,actor,hero,dt)=>{
    const {seat:s,life}=hero;
    const reset=cut!==life.cutId;
    cut=life.cutId;
    const soft=s?.foam||0,rest=s?.rest||0,seat=s?.place.seat||0;
    const weight=soft?smooth((s.down-.87)/.123):0;
    const lying=smooth((rest-.38)/.57);
    for(let j=0;j<points.length;j++){
      const at=j*4;
      let pressure=0;
      if(soft){
        const {i,p}=points[j];
        const [x,y,z]=transform(actor,transform(frame.subarray(i),p));
        const h=y-seat;
        const radius=j===0?.354:j===1?.304:j===2?.234:j<5?.152:j<7?.128:.111;
        if(j===0)pressure=weight*soft;
        else if(j===1)pressure=lying*.024;
        else if(j===2){
          const leaning=s.place.kind==='daybed'?
            smooth((s.tuck-.592)/.29)*(1-lying)*smooth((-1.704-x)/.121):0;
          pressure=lying*(.021+.046*smooth((.282-h)/.105))+.022*leaning;
        }
        else if(j<5)pressure=.017*lying*smooth((.135-h)/.084);
        else if(j<7)pressure=.011*weight*smooth((.164-h)/.068);
        else pressure=.013*weight*smooth((.103-h)/.057);
        data[at]=x;data[at+1]=z;
        data[at+3]=1/(radius*radius);
      }
      // Critically damped foam. Compression follows the body promptly,
      // release takes a little longer. A clock cut has no previous load.
      const displacement=data[at+2]-pressure;
      if(reset||Math.abs(displacement)<.000025&&Math.abs(speed[j])<.001){
        data[at+2]=pressure;speed[j]=0;
      }else{
        const w=displacement>0?17:39;
        const k=speed[j]+w*displacement;
        const decay=Math.exp(-w*dt);
        data[at+2]=Math.max(0,pressure+(displacement+dt*k)*decay);
        speed[j]=(speed[j]-w*dt*k)*decay;
      }
    }
    life.pressure=data;
    return data;
  };
};
// Sweep the braid along the pillow or the outside of a chair back.
// Project each link on its own sphere so neither the ties nor the braid
// stretch as the head turns. Unmodified child joints keep their local pose.
Apt.restBraid=(order,slot)=>{
  const {unit,mix,clamp,dot,add,sub,mul,times,aim,rotation,transform}=Apt;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const chain=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'].map(n=>16*slot(n));
  const active=new Set(chain);
  const nodes=order.filter(([i,parent])=>{
    if(active.has(parent))active.add(i);
    return active.has(i);
  }).map(([i,parent,...p])=>({i,parent,p}));
  const bind=new Map(nodes.map(o=>[o.i,o.p]));
  const last=chain.length-1;
  return (frame,hero)=>{
    const seat=hero.seat;
    if(!seat)return;
    const {place,down,tuck,rest}=seat;
    const chair=place.kind==='chair',sofa=place.kind==='sofa',sill=place.kind==='daybed';
    const lie=smooth((rest-.24)/.58),lean=sill?smooth((tuck-.33)/.54):0;
    const load=chair?smooth((down-.17)/.64):Math.max(lie,lean);
    if(load<=0)return;
    const world=rotation(hero.yaw,hero.x,hero.z),local=rotation(-hero.yaw);
    const facing=place.face??place.yaw;
    const front=[Math.sin(facing),0,Math.cos(facing)];
    const mat=i=>frame.subarray(i,i+16);
    const delta=new Map();
    for(const {i,parent,p} of nodes){
      const m=mat(i),at=transform(mat(parent),p);
      const j=chain.indexOf(i);
      let change=delta.get(parent);
      if(j>=0&&j<last){
        const len=sub(bind.get(chain[j+1]),p);
        const base=transform(m,len,0);
        const v=transform(world,base,0),l=Math.hypot(...v);
        const a=transform(world,at);
        let direction=unit(v);
        if(chair){
          const gap=dot(sub(a,[place.x,0,place.z]),front);
          const clearance=j>2?.178:.21;
          const drape=smooth((.092-gap-clearance)/.12);
          direction=unit(add(direction,mul(front,drape*.71)));
          const behind=dot(direction,front);
          const need=clamp((-clearance-gap)/l,-1,.74);
          if(behind<need)direction=unit(add(direction,mul(front,need-behind)));
        }else{
          const settle=sofa?[.26,-.35,-.96]:[.89,-.36,sill?.033:-.25];
          const side=[.236,-.845,.537];
          const path=side.map((v,k)=>mix(v,settle[k],lie));
          const goal=unit(path);
          direction=unit(goal.map((v,k)=>mix(direction[k],v,.78)));
          if(sill&&a[0]<-1.83&&a[1]<1.03)direction[0]=Math.max(.313,direction[0]);
          if(sill&&a[2]<-4.29)direction[2]=Math.max(.135,direction[2]);
          if(sofa&&a[0]>4.2)direction[0]=Math.min(-.08,direction[0]);
          const pillow=sofa?smooth((a[2]+1.79)/.155):
            sill?smooth((-a[0]-1.591)/.205):smooth((-a[0]-5.085)/.195);
          const floor=place.seat+.033+.054*pillow+(j>2?.029:0);
          const min=clamp((floor-a[1])/l,-1,.72);
          if(direction[1]<min){
            const h=unit([direction[0],0,direction[2]]);
            direction=mul(h,Math.sqrt(1-min*min));
            direction[1]=min;
          }
        }
        const goal=transform(local,direction,0);
        const next=unit(goal.map((v,k)=>mix(base[k]/l,v,load)));
        change=dot(unit(base),next)<-.9999?rotation(Math.PI):aim(base,next);
      }
      if(change){
        delta.set(i,change);
        m.set(times(change,m));m.set(sub(at,transform(m,p,0)),12);
      }
    }
  };
};
Apt.foamField=`
  uniform vec4 loads[9]; // X, Z, deflection, inverse squared falloff radius
  // Give the horizontal pillow a little sideways play when the hips
  // settle against its edge. Its cloth boundary follows this same offset.
  float bolsterShift(){
    float nearSeat=1.-smoothstep(.38,.51,distance(loads[0].xy,vec2(-1.516,-4.12)));
    // Let the near end compress rather than trapping a skirt between
    // the hip and the pillow when both knees are up.
    return 4.48*loads[0].z*nearSeat*smoothstep(1.231,1.512,-loads[0].x);
  }
  // Height and derivatives. Compact support keeps adjacent objects still.
  vec3 dent(vec2 xz,bool pillow){
    vec3 field=vec3(0.);
    for(int i=0;i<9;i++){
      vec4 b=loads[i];
      vec2 d=xz-b.xy;
      float q=max(0.,1.-dot(d,d)*b.w);
      float depth=b.z;
      if(i==2&&!pillow)depth*=.19;
      if(pillow&&i!=2)depth*=.72;
      field+=depth*q*q*vec3(q,-6.*b.w*d);
    }
    return field;
  }
`;
// Let the tails of the sash curl along an obstacle. Measure the excess
// in room space so the same contact holds while the pelvis turns.
Apt.foldRibbon=`
  float foldDistance(float d){
    return d>0.?d*d/(d+.038):0.;
  }
  vec3 foldTie(vec3 v){
    vec3 p=(toRoom*vec4(v,1.)).xyz;
    vec3 move=vec3(0.);
    if(padType==1.){
      float d=foldDistance(p.x-4.285);
      move+=d*vec3(-1.,.41,.53*clamp((p.z-toRoom[3].z)*15.,-1.,1.));
    }else if(padType==2.){
      float d=foldDistance(-4.384-p.z);
      move+=d*vec3(.42,.29,1.);
      float w=smoothstep(.445,.539,p.y);
      move+=w*foldDistance(-1.847-p.x)*vec3(1.,.26,.44);
    }else if(padType==0.){
      float back=(1.-smoothstep(.18,.24,abs(p.z+1.869)))*
        (1.-smoothstep(.18,.22,abs(p.y-.749)))*
        (1.-smoothstep(-1.115,-.96,p.x));
      move-=back*foldDistance(p.x+1.183)*vec3(1.,.45,0.);
    }
    return v+transpose(mat3(toRoom))*move;
  }
`;
Apt.foamSurface=`
  uniform vec3 clothPull; // pull, breath, thickness of the classic blouse bow
  uniform float quiltFold;
  float bell(float x){return exp(-x*x);}
  vec3 quiltSurface(vec2 uv){
    float u=min(1.,uv.x),v=uv.y;
    float k=clothPull.x;
    float amount=mix(.104,1.,smoothstep(0.,1.,k));
    // The loose corner falls to the empty half. Keep the fold clear of
    // the insteps on her side, even as she swings both legs off the bed.
    float loose=quiltFold*(1.-smoothstep(.02,.34,k));
    amount+=loose*(.021+.242*bell((v-.267)/.198)+.052*bell((v-.374)/.081)+.009*sin(v*21.));
    float x=-3.627+amount*u*(-1.515+.021*sin(17.*v))+.053*bell(u/.041);
    float z=-3.589+1.751*v+.051*(bell((1.-v)/.043)-bell(v/.043));
    // Do not scale the relief with the remaining blanket length. The
    // advancing hem must clear shoes, knees and hands before settling.
    float centre=z+2.313;
    float feet=.213*bell((x+3.956)/.203);
    float knees=.196*bell((x+4.459)/.347);
    float body=.291*smoothstep(4.21,4.757,-x);
    // Smooth union of the shin and upper body profiles. A sharp max
    // produces a valley right over the higher of the two bent knees.
    float legs=knees+feet;
    float joinHeight=max(.096-abs(body-legs),0.);
    float curve=max(body,legs)+joinHeight*joinHeight/.384;
    curve-=.009*bell(centre/.056)*bell((x+4.285)/.416);
    curve+=clothPull.z*bell((x+5.138)/.105)*bell(centre/.106);
    float chest=bell((x+5.049)/.278);
    float width=mix(.356,.418,smoothstep(4.35,4.7,-x));
    float bodyMask=exp(-pow(abs(centre/width),4.));
    float lift=smoothstep(.0,.139,k);
    float loft=(curve+chest*clothPull.y)*bodyMask*lift;
    float sweep=.069*sin(3.14159265*k)*bell((1.-u)/.187);
    float edge=.027*bell((u-.949)/.044)-.032*bell((1.-u)/.021);
    float rib=.012*sin(37.*v+2.13*cos(9.*u))+.007*sin(27.*u+14.*v);
    rib*=1.-.34*lift*bodyMask;
    rib+=.009*sin(45.*u+6.*v)*bell((abs(centre)-.317)/.114)*lift;
    float hem=.12*(bell(v/.026)+bell((v-1.)/.024))+.046*bell(u/.022);
    float y=.506+loft+sweep+mix(.28,1.,lift)*(edge+rib-hem);
    y+=loose*(.039*bell((u-.76-.149*sin(v*7.))/.115)+.021*bell((u-.39)/.083)+.86*rib-.4*hem);
    // Round the turn-down over the shoulders and back under itself.
    float turn=max(0.,uv.x-1.)*50.;
    x-=.009*sin(turn);
    y-=.011*(1.-cos(turn))+.004*sin(turn);
    return vec3(x,y,z);
  }
  // 31..33 seat pads, 34..35 throws, 36..38 sleeping pillows, 39 bolster.
  void soften(inout vec3 p,inout vec3 n,int tag){
    if(tag==39){
      float w=smoothstep(-2.19,-1.91,p.x);
      vec2 side=p.zy-vec2(loads[2].y,.773);
      float pressure=loads[2].z*exp(-17.*dot(side,side))*(1.-smoothstep(.22,.375,abs(loads[2].x+1.85)));
      p.x-=w*pressure;
      return;
    }
    if(tag==37)p.x-=bolsterShift()*smoothstep(-1.924,-1.712,p.x);
    bool pillow=tag>=36;
    vec3 f=dent(p.xz,pillow);
    float top=tag==31?.409:tag==32?.4355:tag==33?.468:tag==34?.404:tag==35?.44:
      tag==36?.498:tag==37?.5285:.545;
    float skin=tag==34||tag==35?.06:pillow?.098:.086;
    float w=smoothstep(top-skin,top,p.y);
    if(tag==33)w=smoothstep(.39,.463,p.y);
    p.y-=f.x*w;
    n=normalize(n+w*n.y*vec3(f.y,0.,f.z));
  }
`;
