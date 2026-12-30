'use strict';
// With an open V or a pointing finger the original diffuse knuckle
// weights can drag the next finger along by a centimetre. Keep the web
// at the palm and isolate the free sections. The glove ends at the web.
Apt.photoWeights=(pos,ids,weights,slot)=>{
  const finger=new Map(),out=weights.slice();
  for(const s of ['.L','.R']){
    for(const key of ['Index','Middle','Ring','Little']){
      for(let i=1;i<=3;i++)finger.set(slot(key+i+s),key);
    }
  }
  for(let i=0,j=0;i<ids.length;i+=4,j+=3){
    let d=finger.get(ids[i]);
    const y=pos[j+1];
    if(!d||!weights[i+1]||y>=.808)continue;
    // In this bind pose Z runs across the knuckles. A few vertices at
    // the web are weighted most strongly to their neighbour. Prefer
    // the finger on their own side when a matching influence exists.
    const z=pos[j+2],key=z>.0245?'Index':z>.012?'Middle':z>0?'Ring':'Little';
    if(d!==key){
      for(let k=i+1;k<i+4;k++)if(weights[k]>.058&&finger.get(ids[k])===key)d=key;
    }
    const t=Apt.clamp((.808-y)/.012);
    const w=1-t*t*(3-2*t);
    let sum=0;
    for(let k=i;k<i+4;k++){
      if(finger.get(ids[k])!==d)out[k]*=w;
      sum+=out[k];
    }
    for(let k=i;k<i+4;k++)out[k]/=sum;
  }
  return out;
};

// A V has a fixed shape in palm space. Fit it once for each photographed
// hand, so a tight fold at the base of the thumb can't pull on the palm
// or make the two bent fingers look like a single, pointed knuckle.
Apt.fitSign=({positions,normals,colors,joints,weights,triangles},slot,frame,sign)=>{
  const {sub,add,dot,mul,unit,cross,clamp,transform}=Apt;
  const points=positions.slice(),directions=normals.slice(),tint=colors.slice();
  const bones=joints.slice(),skin=weights.slice(),at=(v,i)=>v.subarray(3*i,3*i+3);
  for(const s of ['.L','.R']){
    if(!(sign&(s==='.L'?1:2)))continue;
    const hand=slot('Hand'+s),m=frame.subarray(hand*16);
    const local=p=>[0,4,8].map(i=>dot(m.subarray(i,i+3),p));
    const wrist=m.subarray(12,15),palm=new Map(),edges=[];
    const groups=new Map();
    for(const [id,finger] of ['Thumb','Index','Middle','Ring','Little'].entries())
      for(let k=1;k<=3;k++)groups.set(slot(finger+k+s),id);
    for(let i=0;i<positions.length/3;i++){
      if(positions[3*i+1]>.843||joints[4*i]!==hand&&!groups.has(joints[4*i]))continue;
      const p=at(positions,i),n=at(normals,i);
      let a=[0,0,0],b=[0,0,0];
      for(let k=i*4;k<i*4+4;k++)if(weights[k]){
        const r=frame.subarray(joints[k]*16);
        a=add(a,mul(transform(r,p),weights[k]));
        b=add(b,mul(transform(r,n,0),weights[k]));
      }
      const x=local(sub(a,wrist));
      palm.set(i,{x,anchor:x.slice(),rest:p,n:unit(local(b)),face:[0,0,0],near:[],
        group:groups.get(joints[i*4]),give:clamp((.839-p[1])/.017)});
    }
    const faces=[];
    for(let j=0;j<triangles.length;j+=3){
      const a=palm.get(triangles[j]),b=palm.get(triangles[j+1]),c=palm.get(triangles[j+2]);
      if(!a||!b||!c)continue;
      faces.push([a,b,c]);
      for(const [u,v] of [[a,b],[b,c],[c,a]]){
        if(u.near.includes(v))continue;
        const length=Math.hypot(...sub(u.rest,v.rest));
        edges.push([u,v,length]);
        u.near.push(v);v.near.push(u);
      }
    }
    // Spread local stretches into adjacent triangles. The anchor term
    // retains the pads of her fingers, particularly at the last joint.
    for(let pass=0;pass<8;pass++){
      for(const [a,b,len] of edges){
        const d=sub(b.x,a.x),size=Math.hypot(...d);
        if(size<1e-7)continue;
        const f=.215*(size-len)/size;
        for(let k=0;k<3;k++){
          a.x[k]+=d[k]*f*a.give;
          b.x[k]-=d[k]*f*b.give;
        }
      }
      for(const a of palm.values()){
        for(let k=0;k<3;k++){
          const avg=a.near.reduce((sum,b)=>sum+(b.x[k]-a.x[k]),0)/(a.near.length||1);
          a.x[k]+=.11*(a.anchor[k]-a.x[k])+.104*avg*a.give;
        }
      }
    }
    for(const [a,b,c] of faces){
      const n=unit(cross(sub(b.x,a.x),sub(c.x,a.x)));
      for(const v of [a,b,c])v.face=add(v.face,n);
    }
    const fingers=Array.from(palm.values()).filter(v=>v.group!==undefined);
    for(const [i,v] of palm){
      if(v.give===0)continue;
      // A soft, warm contact tone on the inner bends and below the
      // crossing thumb, computed from the other fingers of this hand.
      const normal=unit(add(mul(v.n,.38),mul(unit(v.face),.62)));
      let shadow=0;
      for(let j=0;j<fingers.length;j+=5){
        const u=fingers[j];
        if(u.group===v.group)continue;
        const dx=u.x[0]-v.x[0],dy=u.x[1]-v.x[1],dz=u.x[2]-v.x[2];
        const d=dx*dx+dy*dy+dz*dz;
        if(d>.000441)continue;
        const toward=(dx*normal[0]+dy*normal[1]+dz*normal[2])/Math.sqrt(d+1e-6);
        shadow=Math.max(shadow,(1-d/.000441)**2*clamp(.25+.86*toward));
      }
      for(let k=0;k<3;k++)tint[i*3+k]*=1-[.301,.488,.439][k]*shadow*v.give;
      points.set(v.x,3*i);directions.set(normal,3*i);
      bones[4*i]=hand;skin.set([1,0,0,0],i*4);
    }
  }
  return {points,directions,tint,bones,skin};
};

// A shutter pose is solved in metres in her own coordinates, with the
// lens on +Z. No household action, clock or previous take is sampled.
Apt.tripRig=(order,slot,stance,heart)=>{
  const {PI,sin,cos,mix,clamp,mul,add,sub,dot,cross,unit,times,transform,rotation,pitch,aim}=Apt;
  const id=n=>16*slot(n),bind=new Map(order.map(([i,,...p])=>[i,p]));
  const off=(a,b)=>sub(bind.get(b),bind.get(a));
  const bank=t=>[cos(t),sin(t),0,0,-sin(t),cos(t),0,0,0,0,1,0,0,0,0,1];
  const angles=(yaw=0,lean=0,tilt=0)=>times(rotation(yaw),times(pitch(lean),bank(tilt)));
  const transpose=m=>[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1];
  const basis=(axis,right)=>{
    const a=unit(axis),c=unit(cross(a,right)),b=cross(c,a);
    return [...a,0,...b,0,...c,0,0,0,0,1];
  };
  const spin=(axis,angle)=>{
    const [x,y,z]=unit(axis),c=cos(angle),s=sin(angle),d=1-c;
    return [c+d*x*x,d*x*y+s*z,d*x*z-s*y,0,
      d*x*y-s*z,c+d*y*y,d*y*z+s*x,0,
      d*x*z+s*y,d*y*z-s*x,c+d*z*z,0,0,0,0,1];
  };
  const element=(m,i)=>m.subarray(i,i+16);
  const sides=[-1,1].map(s=>{
    const k=name=>id(name+(s>0?'.L':'.R'));
    const fore=k('Forearm'),arm=k('UpperArm'),hand=k('Hand'),clav=k('Clavicle');
    const fingers=['Index','Middle','Ring','Little','Thumb'].map(n=>[1,2,3].map(j=>k(n+j)));
    const base=off(hand,k('Middle1')),across=off(k('Little1'),k('Index1'));
    return {s,clav,arm,fore,elbow:k('Elbow'),hand,fingers,
      palm:transpose(basis(base,across)),upper:off(arm,fore),lower:off(fore,hand)};
  });
  const [root,hips,spine,chest,top,neck,head]=['Root','Hips','Spine','Chest','UpperChest','Neck','Head'].map(id);
  const legs=new Map(sides.map(({s})=>{
    const bone=n=>id(n+(s>0?'.L':'.R'));
    return [bone('Thigh'),{s,knee:bone('Shin'),foot:bone('Foot')}];
  }));
  const eyes=[id('Eye.L'),id('Eye.R')];
  const plait=['Plait.1','Plait.2','Plait.3','Plait.4','Plait.5','PlaitTip'].map(id);
  const plaits=new Map(plait.slice(0,5).map((i,j)=>[i,plait[j+1]]));
  const heartBones=new Set(sides.flatMap(l=>[l.clav,l.arm,l.elbow,l.fore,l.hand,...l.fingers.flat()]));
  // Smile, open mouth, happy eyelids, alert, pout, gasp, wink.
  const faces={
    peace:[.91,.164,0,.14,0,0,0],hello:[.825,.47,0,.115,0,0,0],
    wink:[.89,.159,0,0,0,0,1],breeze:[.432,.015,0,.018,0,0,0],
    grin:[1,.34,.995,0,0,0,0],hush:[.243,.032,0,.16,.185,.18,0],
    turn:[.777,.035,0,.08,0,0,0],heart:[.982,.152,0,0,0,0,0],
    guide:[.774,.343,0,.227,0,0,0],cheers:[.994,.221,1,0,0,0,0],
    wish:[.71,.037,.989,0,0,0,0],look:[.267,.096,0,.119,0,.035,0]
  };
  return shot=>{
    const {id:style,selfie}=shot.look.pose,skirt=shot.look.outfit==='classic';
    const rng=Apt.seed(Math.imul(shot.seed^shot.at,0x7d24bb77));
    const side=shot.side??(rng()<.5?-1:1);
    const scale=.95+.087*rng(),lift=rng()-.5,turn=style==='turn',present=style==='guide';
    const field=selfie?75+lift*4:turn?35.5:style==='look'?39.6:42.2;
    const distance=selfie?.469:(turn?2.017:style==='look'?1.846:1.689)*scale;
    // Keep the shoulder carrying the plait clear of a sleeve raised
    // across the face. The selfie still uses the original camera hand.
    const front=shot.look.hair==='loose',openShoulder=front&&side<0&&['hush','grin'].includes(style);
    const body=front&&style==='wish'?-.374+.062*lift:side*(turn?-1.337:present?.37:style==='look'?-.83:
      style==='heart'?.137:selfie?(openShoulder?.116:-.227)+.053*lift:.37+.077*lift);
    const tilt=({peace:.163,hello:-.094,wink:-.172,breeze:-.059,grin:.118,
      hush:.058,heart:.084,turn:-.08,guide:-.064,wish:-.017,cheers:.128,look:.028})[style];
    const chestAngle=turn?body*.654:body*.89;
    const spineAngle=body*.932;
    const hipShift=turn?.034:style==='wish'?.015:.023;
    const lean=style==='grin'?.123:selfie?.056:style==='wish'?.072:.018;
    const sway=side*(turn?-.052:style==='cheers'?.103:present?.071:style==='wish'?.021:(selfie?.018:.046));
    const frame=new Float32Array(stance.length),at=i=>element(frame,i);
    const target=new Map(),delta=new Map(),set=(i,rot)=>target.set(i,rot);
    const headAt=()=>transform(at(head),[0,1.412,.071]);
    const adjusted=rotation(body,side*hipShift,0);
    const neckTilt=side*(tilt+.042*lift);
    // In a full portrait put the weight over one shoe. The unloaded leg
    // steps a little ahead, with the knee soft and both soles still flat.
    // The hands, hair and fabric all inherit the resulting pelvis frame.
    const support=(turn||style==='look'||style==='heart')?-side:side;
    const shift=style==='wish'?.011:style==='heart'?.024:turn?.041:.033;
    if(!selfie)set(hips,angles(body-support*.084,0,support*shift));
    function stanceLeg(thigh,{s,knee,foot},start){
      const planted=s===support;
      const stride=turn?.094:style==='cheers'?.083:style==='wish'?.035:.061;
      const x=s*(style==='cheers'?.084:.068)-support*shift;
      const z=planted?-.031:stride+.012*lift;
      const ankle=add(transform(at(hips),bind.get(hips)),transform(rotation(body),[x,0,z],0));
      ankle[1]=bind.get(foot)[1];
      const toe=body+s*(planted?.111:turn?.196:.068);
      const yaw=rotation(toe);
      const upper=transform(yaw,off(thigh,knee),0),lower=transform(yaw,off(knee,foot),0);
      Apt.fitLeg(()=>yaw,(bone,r)=>set(bone,r),{
        thigh,shin:knee,shoe:foot,upper,lower,target:ankle,sole:yaw,
        aim:transform(yaw,[s*.045,0,1],0),turnWeight:1
      },start);
    }
    set(spine,angles(spineAngle,lean*.52,.487*sway));
    set(chest,angles(chestAngle,lean*.815,sway));
    set(top,angles(chestAngle,lean,sway));
    const eye=[selfie?side*.097:0,selfie?1.504+lift*.102:1.356+lift*.327,distance];
    const glance=style==='look'?-side*.838:turn?-side*.219:style==='breeze'?side*.078:0;
    let look;
    function setHead(i,pos){
      const d=sub(eye,pos);
      const pan=Math.atan2(d[0],d[2])+glance;
      const tip=-Math.atan2(d[1]-(i===neck?.142:.062),Math.hypot(d[2],d[0]))+
          (style==='wish'?.217:style==='look'?-.117:style==='grin'?.081:.029);
      const r=i===neck?angles(mix(chestAngle,pan,.438),mix(lean,tip,.46),neckTilt*.49):
        angles(pan*.835,tip*.855,neckTilt);
      if(i===head)look=r;
      return r;
    }
    const poseHand=(limb,type,direction,palm,fold=.28)=>{
      const {s,hand,fingers}=limb;
      const dir=unit(direction),edge=mul(unit(cross(palm,dir)),s);
      const normal=mul(cross(dir,edge),s),axis=times(basis(dir,edge),limb.palm);
      set(hand,axis);
      // Spread at the knuckle alone. Each outer joint flexes in
      // the same plane, and the thumb settles against the curled tips.
      const flat=type==='wave',v=type==='v',prayer=type==='prayer',point=type==='hush';
      const loose=type==='rest'||type==='back'||type==='present';
      const thumbPath=loose?[[.91,.324,.177],[.921,.063,.222],[.884,-.088,.246]]:
        type==='hair'?[[.899,.165,.267],[.916,-.069,.432],[.913,-.221,.425]]:
        v?[[.848,.123,.52],[.727,-.690,.518],[.476,-.87,-.253]]:
        point||type==='puff'||type==='grip'?
        [[.845,.039,.58],[.691,-.569,.449],[.354,-.95,-.018]]:
        prayer?[[.955,.325,.092],[.96,.225,.123],[.95,.135,.12]]:
        flat?[[.798,.521,.239],[.886,.351,.286],[.961,.22,.15]]:
        [[.814,.338,.376],[.818,.036,.513],[.735,-.201,.645]];
      for(let k=0;k<5;k++){
        const chain=fingers[k],thumb=k===4;
        const tilt=[.094,.011,-.063,-.127,0][k];
        let spread=tilt*(flat?1.28:prayer?.127:loose?.51:.68);
        let curl=fold*(.84+.137*k);
        if(v){spread=[.237,-.20,.025,.046,0][k];curl=k<2?.012:k===2?.943:.997}
        if(point){spread=tilt*.41;curl=k?.91:.048}
        if(type==='puff'){curl=.821+.038*k;spread=.05-.023*k}
        if(type==='hair'){curl=k<2?.119:.183;spread*=1.21}
        if(prayer)curl=.013;
        let prev=axis;
        for(let j=0;j<3;j++){
          const angle=curl*(v&&k>=2?[1.44,3.08,4.18]:[1.22,2.742,3.525])[j],jnt=chain[j];
          const [a,b,c]=thumb?thumbPath[j]:[cos(angle)*cos(spread),cos(angle)*sin(spread),sin(angle)];
          const goal=add(add(mul(dir,a),mul(edge,b)),mul(normal,c));
          const along=j===2?off(chain[1],jnt):off(jnt,chain[j+1]);
          prev=times(aim(transform(prev,along,0),goal),prev);
          set(jnt,prev);
        }
      }
      return axis;
    };
    function solve(l,shoulder){
      const {s,arm,fore,elbow,upper,lower}=l;
      const face=headAt(),self=selfie&&s===side,far=s===-side;
      const local=(x,y,z)=>add(face,transform(look,[s*x,y,z],0));
      let wrist,dir,normal,type='rest',fold=.18,pole=[s*.16,-1,-.36];
      if(self){
        // Phone lens a little above and inboard of the gripping hand.
        wrist=add(eye,[s*.058,-.146,openShoulder?-.079:-.041]);
        pole=[s*.367,-1,.158];type='grip';dir=[s*.21,.175,.966];normal=[-s,0,.12];fold=.72;
      }else if(style==='peace'||style==='cheers'){
        const high=style==='cheers'?(far?1:-1):0;
        wrist=local(high?.184-.012*high:.15,high?-.088+.028*high:-.076,.108);
        // Turn the palm to the lens with the forearm. Keeping the thumb
        // over the folded fingers leaves the two raised fingers clear.
        dir=[s*(.147-.091*high),1,-.06];normal=[-s*.155,.064,1];type='v';
        // Lift the left elbow clear of the bow over her shoulder.
        pole=[front&&s>0?.925:.53*s,-1,.409];
      }else if(style==='hello'){
        wrist=local(.215,-.052,.065);type='wave';dir=[s*.234,1,.065];
        normal=[-.149*s,-.012,1];fold=.049;pole=[s*.143,-1,.25];
      }else if(style==='wink'){
        // Reach past the locks with the knuckle, then back to the cheek
        // with the fingertip. Both temples keep their original hair.
        wrist=local(.093,-.127,.035);type='hush';dir=[-.537*s,1,-.545];
        normal=[-s,.063,-.44];pole=[s*.471,-1,.155];
      }else if(style==='hush'){
        wrist=local(.038,-.142,.06);type='hush';dir=[-s*.253,1,-.219];
        normal=[-s,.043,-.47];pole=openShoulder?[s*.83,-1,.344]:[s*.43,-1,-.16];
      }else if(style==='breeze'){
        wrist=local(.147,-.051,.036);type='hair';dir=[-s*.425,1,-.315];
        normal=[-s,-.108,-.211];pole=[s*.474,-1,-.116];
      }else if(style==='grin'){
        wrist=local(.074,-.118,.078);type='puff';
        dir=[-s*.486,1,.119];normal=[-s,.088,-.779];pole=[s*.443,-1,.021];
      }else if(present&&far){
        wrist=add(shoulder,[s*.287,-.026,.138]);type='present';fold=.108;
        dir=[s,.281,.289];normal=[-s*.345,.95,.392];pole=[s*.18,-1,-.011];
      }else if(style==='look'&&!far){
        wrist=add(shoulder,transform(at(top),[s*.006,-.102,.117],0));
        dir=transform(at(top),[-s*.847,.552,-.105],0);
        normal=transform(at(top),[-s*.385,-.234,-1],0);
        type='rest';fold=.124;pole=transform(at(top),[s*.214,-1,.287],0);
      }else if(style==='wish'){
        wrist=[s*.0365,1.202,.22];type='prayer';dir=[-s*.214,1,.224];
        normal=[-s,-.184,-.114];pole=[s*.021,-1,.162];
      }else{
        const behind=turn&&far;
        const rel=p=>transform(at(top),p,0);
        type=behind?'back':'rest';fold=behind?.283:.233;
        // The two flounces flare beyond her hip, especially where the
        // trailing fingers curl in. Give them room without lifting the arm.
        const out=!skirt?0:behind?.09:turn?.048-.006*s:style==='look'?.044:.008;
        const drop=behind?[s*(.006+out),-.377,-.099]:turn?[s*(.073+out),-.389,.062]:[s*(.061+out),-.391,.082];
        wrist=add(shoulder,rel(drop));
        dir=rel(behind?[-s*.095,-1,-.15]:turn?[-s*.046,-1,.146]:[-s*.082,-1,.264]);
        normal=rel(turn?[-s,.048,-.43]:[-s,-.087,.23]);
        pole=rel(behind?[s*.54,-.36,-.36]:[s*.349,-.251,-.92]);
      }
      const u=Math.hypot(...upper),v=Math.hypot(...lower);
      const d=sub(wrist,shoulder),axis=unit(d);
      const reach=clamp(Math.hypot(...d),Math.abs(u-v)+.002,u+v-.0019);
      const a=(u*u+reach*reach-v*v)/(2*reach),b=Math.sqrt(Math.max(0,u*u-a*a));
      const up=add(mul(axis,a),mul(unit(sub(pole,mul(axis,dot(pole,axis)))),b));
      const down=sub(mul(axis,reach),up);
      // Share axial twist with the cuff and elbow. The bend limit
      // rotates the entire palm before posing any of its fingers.
      const shaft=unit(down),palm=unit(dir);
      const bend=Math.acos(clamp(dot(shaft,palm),-1,1));
      const restCap=turn&&skirt?.168:.226;
      const cap=type==='v'?.428:type==='back'?.441:type==='rest'?restCap:type==='hair'?.538:.405;
      if(bend>cap){
        const change=spin(cross(palm,shaft),bend-cap);
        dir=transform(change,dir,0);normal=transform(change,normal,0);
      }
      const handAxis=poseHand(l,type,dir,normal,fold);
      const upperFrame=times(aim(transform(at(l.clav),upper,0),up),at(l.clav));
      const swung=times(aim(transform(upperFrame,lower,0),down),upperFrame);
      const cuff=times(aim(transform(handAxis,lower,0),down),handAxis);
      const r=times(cuff,transpose(swung));
      const twist=Math.atan2(dot(shaft,[r[6]-r[9],r[8]-r[2],r[1]-r[4]]),r[0]+r[5]+r[10]-1);
      const foreFrame=times(spin(shaft,twist*.903),swung);
      const armFrame=times(spin(up,twist*.255),upperFrame);
      set(arm,armFrame);set(fore,foreFrame);
      const half=unit(add(unit(up),shaft));
      const elbowFrame=times(spin(half,twist*.53),times(aim(transform(upperFrame,upper,0),half),upperFrame));
      set(elbow,elbowFrame);
    }
    // The skeleton's arm nodes precede its neck on some releases. Walk
    // the central chain first, then solve both hands relative to the face.
    const arms=new Set(heartBones);
    function bone(i,parent){
      const p=bind.get(i),src=element(stance,i);
      const pos=i===root?transform(adjusted,transform(src,p)):transform(at(parent),p);
      const old=delta.get(parent)||adjusted;
      let r;
      if(i===neck||i===head)r=setHead(i,pos);
      else if(eyes.includes(i)){
        const d=unit(transform(transpose(look),sub(eye,pos),0));
        const pan=style==='look'?-side*.051:clamp(d[0]*.175,-.051,.051);
        const tip=clamp(-d[1]*.157,-.043,.044);
        r=times(look,angles(pan,tip));
      }else if(style==='heart'&&heartBones.has(i)){
        const change=times(at(top),transpose(element(heart,top)));
        r=times(change,element(heart,i));
      }else{
        if(!selfie&&legs.has(i))stanceLeg(i,legs.get(i),pos);
        for(const limb of sides){
          if(i===limb.clav){
            const far=limb.s!==side;
            const rise=selfie?far?.112:.167:style==='cheers'?far?.145:.093:present&&far?.089:.022;
            set(i,times(at(top),angles(-limb.s*rise*.756,0,limb.s*rise)));
          }
          if(i===limb.arm)solve(limb,pos);
        }
        r=target.get(i)||times(old,src);
        if(plaits.has(i)){
          const a=off(i,plaits.get(i)),d=unit(transform(r,a,0));
          const fall=[.354,-.826,-.303];
          r=times(aim(d,add(mul(d,.37),mul(fall,.63))),r);
        }
      }
      const m=at(i);m.set(r);m.set(sub(pos,transform(m,p,0)),12);
      delta.set(i,times(m,transpose(src)));
    }
    for(const [i,parent] of order)if(!arms.has(i))bone(i,parent);
    for(const [i,parent] of order)if(arms.has(i))bone(i,parent);
    const [smile,open,joy,alert,pout,gasp,wink]=faces[style];
    const aimAt=add(headAt(),[0,selfie?-.057:style==='look'?-.363:-.319,0]);
    const camera=Apt.view(eye,unit(sub(eye,aimAt)));
    const lens=Apt.perspective(field*PI/180,1,.093,8);
    lens[8]=-side*(selfie?.328:style==='cheers'?.307:present?.47:.421);
    lens[9]=selfie?.032:0;
    const roll=bank((selfie?.059:.009)*lift*2);
    const view=times(roll,camera);
    // Allow headroom for her actual hair after roll and the off-axis shift.
    function clearance(p,r){
      const [,y,z]=transform(view,transform(at(head),p)),d=-z;
      const slope=(y*d+r*Math.sqrt(d*d+y*y-r*r))/(d*d-r*r);
      lens[9]=Math.max(lens[9],lens[5]*slope-.904);
    }
    clearance([0,1.445,.003],.116);
    if(shot.look.hair==='bun')clearance([-.038,1.579,-.089],.081);
    const sign=style==='cheers'?3:style==='peace'?(side<0?1:2):0;
    return {frame,lids:[0,joy,smile,open],extra:[alert,pout,gasp],wink,side,sign,
      view,vp:times(lens,view),eye,focus:headAt()};
  };
};
