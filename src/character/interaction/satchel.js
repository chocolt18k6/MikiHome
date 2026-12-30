'use strict';
// Classic purse. Units are metres. Work in actor space, after both arm
// solvers, so the clearance is independent of camera and playback rate.
Apt.satchelRig=(order,slot)=>{
  const {transform,times,sub,add,dot,mul,rotation,unit}=Apt;
  const {id,off,bind,spin,basis,transpose,angles,blend,lerp,ease}=Apt.rigSpace(order,slot);
  const step=(x,a,b)=>ease((x-a)/(b-a));
  const bag=id('Satchel'),hips=id('Hips'),thigh=id('Thigh.R'),knee=id('Shin.R');
  // Centre and axes of the raised leather seam, in the unposed model.
  const seam=[-.068,.95848,.13544];
  const along=[.84186,-.25746,.47433],up=[.49076,.73086,-.47434],out=[-.22454,.63211,.74163];
  const local=transpose(basis(along,up));
  const fore=id('Forearm.R'),sleeve=basis(off(fore,id('Hand.R')),[0,0,1]);
  // A few swept sections follow the taper and the asymmetric cut of
  // the cuff. The wide end stops just short of the glove.
  const sections=[
    [.020,-.003,0,.036],[.054,-.003,-.003,.035],[.089,-.004,-.009,.034],
    [.121,-.004,-.011,.034],[.154,-.004,-.011,.034],[.183,0,-.008,.036],[.199,-.002,-.007,.035]
  ].map(v=>[add(bind.get(fore),transform(sleeve,v,0)),v[3]]);
  function clearance(m,arm,belt,origin){
    const points=sections.map(([p,r])=>[sub(transform(arm,p),belt),r]);
    const distance=angle=>{
      const turn=rotation(angle),axes=times(turn,m),c=transform(turn,origin,0);
      const u=transform(axes,along,0),v=transform(axes,up,0),n=transform(axes,out,0);
      let gap=1;
      for(const [p,r] of points){
        const d=sub(p,c);
        const x=Math.max(0,Math.abs(dot(d,u))-.073);
        const y=Math.max(0,Math.abs(dot(d,v))-.049);
        const z=Math.max(0,Math.abs(dot(d,n))-.031);
        gap=Math.min(gap,Math.sqrt(x*x+y*y+z*z)-r);
      }
      return gap;
    };
    const d=distance(0);
    if(d>=0)return 0;
    // Stop at the first safe position. A grazing contact must not send
    // the purse round the belt, even if sliding cannot clear that pose.
    const target=.004*step(-d,0,.006),limit=Math.min(.335,-d*21);
    let lo=0,hi=0,best=d;
    for(let i=1;i<=6;i++){
      const candidate=limit*i/6,gap=distance(candidate);
      if(gap>best){hi=candidate;best=gap}
      if(gap>=target)break;
      lo=candidate;
    }
    if(best<target)return hi;
    for(let i=0;i<6;i++){
      const mid=(lo+hi)*.5;
      if(distance(mid)<target)lo=mid;else hi=mid;
    }
    return hi;
  }
  return (frame,life,seat)=>{
    const mat=i=>frame.subarray(i,i+16),point=i=>transform(mat(i),bind.get(i));
    const {down=0,tuck=0,rest=0}=seat||{};
    const belt=point(hips),m=mat(bag),origin=sub(transform(m,seam),belt);
    const load=seat?.place.kind==='floor'?step(down,.045,.478):step(down,.16,.8);
    let axis=m,offset=origin;
    if(load<1){
      const slide=life?clearance(m,mat(fore),belt,origin):0;
      if(!load&&!slide)return;
      const turn=rotation(slide);
      axis=times(turn,m);
      offset=transform(turn,origin,0);
    }
    if(load){
      // The lap and the forearm close the space in front of the waist.
      // Stand the bag on its narrow edge beside the thigh. As the knee
      // rises the same edge tips forward, staying outside the stocking.
      const lift=unit(sub(point(knee),point(thigh)))[1];
      const raised=Math.max(step(tuck,.055,.227),step(lift,.005,.68));
      const side=lerp([-.172,.064,-.007],[-.186,.101,.079],raised);
      const upright=times(angles(...lerp([-1.47,-.09,-.113],[-1.467,-.124,-.023],raised)),local);
      offset=lerp(offset,side,load);
      axis=blend(axis,upright,load);
      if(rest>0){
        // Lying down transfers the load from the lap to her waist.
        const lie=step(rest,.34,.816),prone=life?.scene.prone?step(life.weight,.28,.74):0;
        const turn=spin([0,1-lie,-lie],.64-1.734*prone);
        const base=add(transform(turn,origin,0),[.017*prone,-.007*(1-prone),.019]);
        offset=lerp(offset,base,lie);
        // Lift past the upper thigh before returning to the belt. A
        // straight interpolation would pass right through her leg.
        const arc=Math.sin(Math.PI*lie);
        offset[0]-=(.013+.123*(1-lie)**3)*arc;
        offset[1]+=.013*arc;
        offset[2]-=.095*arc;
        axis=blend(axis,times(turn,m),lie);
      }
    }
    const at=sub(add(belt,offset),transform(axis,seam,0));
    m.set(axis);m.set(at,12);
  };
};

// The left shoulder strap and its two rings share an anchor. Fade the
// clavicle weight along the chain to leave the brooch on the chest.
Apt.strapBinding=({positions,joints,weights},slotOf)=>{
  const {clamp}=Apt;
  const chest=slotOf('UpperChest'),clav=slotOf('Clavicle.L');
  function fade(t){t=clamp(t);return t*t*(3-2*t)}
  for(let j=0,i=0;j<joints.length;j+=4,i+=3){
    if(joints[j]!==chest || weights[j+3])continue;
    const x=positions[i],y=positions[i+1];
    if(x<.03 || x>.095 || y<1.208 || y>1.29)continue;
    const w=weights[j]*fade((x-.030)/.078)*fade((y-1.208)/.049);
    weights[j]-=w;weights[j+3]=w;joints[j+3]=clav;
  }
};

// Each link is a separate closed island. Recover the two continuous runs
// from the classic model once, leaving studs, buckles and clasps alone.
Apt.chainRig=(order,slot,{positions,indices,joints,weights})=>{
  const {transform,times,sub,add,mul,unit,cross,dot,clamp}=Apt;
  const {id,bind,align,transpose,lerp,ease}=Apt.rigSpace(order,slot);
  const thigh=id('Thigh.R'),knee=id('Shin.R'),spine=id('Spine'),chest=id('Chest'),top=id('UpperChest');
  const count=positions.length/3,labels=new Float32Array(count);
  const parent=Int32Array.from({length:count},(_,i)=>i);
  const root=i=>i===parent[i]?i:parent[i]=root(parent[i]);
  for(let i=0;i<indices.length;i+=3){
    const a=root(indices[i]);
    parent[root(indices[i+1])]=a;parent[root(indices[i+2])]=a;
  }
  const sets=new Map();
  for(let i=0;i<count;i++){
    const key=root(i);
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(i);
  }
  const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  const links=[];
  for(const verts of sets.values()){
    if(verts.length<36||verts.length>39)continue;
    const rest=[0,1,2].map(j=>{
      const x=verts.map(i=>positions[i*3+j]);
      return .5*(Math.max(...x)+Math.min(...x));
    });
    links.push({verts,rest});
  }
  const tangent=(p,i)=>unit(sub(p[Math.min(i+1,p.length-1)],p[Math.max(0,i-1)]));
  let length=0;
  function run(from){
    const list=[];
    let start=from;
    while(links.length){
      let best=-1,limit=.0088;
      for(let i=0;i<links.length;i++){
        const d=distance(start,links[i].rest);
        if(d<limit){limit=d;best=i}
      }
      if(best<0)break;
      const ring=links.splice(best,1)[0];
      ring.row=length++;
      for(const v of ring.verts)labels[v]=ring.row+1;
      list.push(ring);start=ring.rest;
    }
    const rest=list.map(r=>r.rest);
    list.forEach((r,i)=>r.along=tangent(rest,i));
    return list;
  }
  const back=run([-.084,1.025,.091]),front=run([-.005,1.004,.135]);
  if(back.length!==58||front.length!==44)throw Error('Unrecognised classic chain topology');
  const data=new Float32Array(length*16);
  // Redistribute the links by distance, not by the original bone weights.
  // Both endpoints stay at the centres of the links threaded into the
  // clasps. Use a short interpolating spline to avoid kinks at the ribs.
  function lay(list,guide,body){
    const arc=[guide[0]],len=[0];
    let total=0;
    for(let i=0;i<guide.length-1;i++){
      const a=guide[Math.max(i-1,0)],b=guide[i],c=guide[i+1],d=guide[Math.min(i+2,guide.length-1)];
      for(let j=1;j<=8;j++){
        const t=j/8,s=1-t;
        const p=[0,1,2].map(k=>b[k]+t*t*(1+2*s)*(c[k]-b[k])+
          .5*s*t*(s*(c[k]-a[k])-t*(d[k]-b[k])));
        total+=distance(p,arc[arc.length-1]);arc.push(p);len.push(total);
      }
    }
    const gap=total/(list.length-1),points=[];
    let j=1;
    for(let i=0;i<list.length;i++){
      const at=gap*i;
      while(j<len.length-1&&len[j]<at)j++;
      points.push(lerp(arc[j-1],arc[j],(at-len[j-1])/Math.max(.000001,len[j]-len[j-1])));
    }
    // Preserve the alternating link planes and wire thickness. Share
    // the change in pitch over the whole run when it crosses the waist.
    const stretch=clamp(gap/.0071,.84,1.57)-1;
    for(let i=0;i<list.length;i++){
      const {along,rest,row}=list[i],dir=tangent(points,i);
      const m=times(align(transform(body,along,0),dir),body);
      for(let v=0;v<3;v++)for(let k=0;k<3;k++)m[4*v+k]+=along[v]*stretch*dir[k];
      const p=sub(points[i],transform(m,rest,0));
      for(let k=0;k<3;k++)m[12+k]=p[k];
      data.set(m,row*16);
    }
  }
  function update(frame){
    const mat=i=>frame.subarray(i,i+16);
    const anchor=r=>{
      let p=[0,0,0];
      const first=r.verts[0]*4;
      for(let j=first;j<first+4;j++)if(weights[j])
        p=add(p,mul(transform(mat(joints[j]*16),r.rest),weights[j]));
      return p;
    };
    const body=mat(spine),inv=transpose(body);
    const local=p=>transform(inv,sub(p,body.subarray(12,15)),0);
    const waist=p=>transform(body,p);
    const ribs=(p,k)=>lerp(transform(mat(chest),p),transform(mat(top),p),k);
    const a=anchor(front[0]),b=local(a);
    // In front, guide the run over the raised sash, buttons and bow.
    // The guides are relative to the spine so a side roll carries the
    // chain around the torso, including when the shoulder moves first.
    const side=ease((-.014-b[0])/.16),right=ease((b[0]+.014)/.092);
    const breast=[.056-.065*side+.013*right,1.107,.119+.009*side];
    const follow=(k,lift)=>{
      const v=lerp(b,breast,k);
      v[2]+=lift*side;
      return waist(v);
    };
    const onChest=ribs(breast,.07);
    // The short run must stay on the torso side of a lifted knee.
    // Route it round the outside of the thigh before crossing the waist.
    const start=transform(mat(thigh),bind.get(thigh)),end=transform(mat(knee),bind.get(knee));
    const leg=unit(sub(end,start));
    const raised=ease((leg[1]-.29)/.51)*side;
    const left=unit(cross(leg,[1,0,0]));
    function behind(p,depth){
      const q=dot(sub(p,start),left);
      return add(p,mul(left,raised*Math.max(0,depth-q)));
    }
    const A=follow(.31,.024),B=follow(.645,.023);
    const corner=lerp(a,A,.43);
    const near=behind(corner,-.015);
    const belly=behind(A,.064),across=behind(B,.079);
    lay(front,[a,near,belly,across,behind(onChest,.073),
      ribs([.064-.045*side+.009*right,1.158,.122+.025*side],.32),
      ribs([.072-.019*side,1.202,.118+.026*side],.75),
      ribs([.081-.004*side,1.236,.089+.005*side],.97),anchor(front[front.length-1])],body);
    const c=anchor(back[0]),d=local(c);
    const pulled=ease((.087-d[2])/.121);
    const high=anchor(back[31]);
    const bend=[-.111-.008*pulled,1.087,.015-.063*pulled];
    const outside=lerp(d,bend,.54);
    outside[0]-=.021*(1-pulled);
    lay(back,[c,waist(outside),waist(bend),ribs([-.101,1.123,-.033-.037*pulled],.18),
      high,anchor(back[40]),anchor(back[50]),anchor(back[back.length-1])],body);
    return data;
  }
  return {update,labels,data};
};
